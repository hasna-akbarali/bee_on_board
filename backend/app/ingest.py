import asyncio
import logging

import fitz  # PyMuPDF
import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# PDF ingestion
# ---------------------------------------------------------------------------

async def ingest_pdf(file_bytes: bytes, filename: str) -> str:
    """Extract all text from a PDF given its raw bytes."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages: list[str] = []
    for page in doc:
        pages.append(page.get_text())
    doc.close()
    return "\n".join(pages)


# ---------------------------------------------------------------------------
# URL ingestion
# ---------------------------------------------------------------------------

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.5",
}

# Minimum characters to consider a scrape successful.
_MIN_CONTENT = 100


def _extract_text_from_html(html: str) -> str:
    """Parse HTML and return clean visible text, preserving link URLs."""
    soup = BeautifulSoup(html, "html.parser")

    # Replace <a href="…"> with "text (url)" BEFORE stripping tags
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        link_text = a.get_text(strip=True)
        if href.startswith("http") and link_text:
            a.replace_with(f"{link_text} ({href})")

    # Strip non-visible/non-content elements
    for tag in soup(["script", "style", "head", "meta", "noscript", "nav", "footer"]):
        tag.decompose()

    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n".join(lines)


def _get_chromedriver_path() -> str:
    """
    Return a path to a working 64-bit chromedriver.exe binary.
    webdriver-manager may download win32 on win64 machines; we detect and
    correct that by downloading the win64 zip ourselves if needed.
    """
    import os
    import zipfile
    import urllib.request
    from webdriver_manager.chrome import ChromeDriverManager

    wdm_result = ChromeDriverManager().install()
    logger.info("webdriver-manager returned path: %s", wdm_result)

    # wdm_result might be chromedriver.exe or another file in the same dir.
    # Find chromedriver.exe in the parent folder.
    result_dir = os.path.dirname(wdm_result)
    exe_path = os.path.join(result_dir, "chromedriver.exe")

    # Already a working 64-bit binary?
    if os.path.exists(exe_path) and "chromedriver-win32" not in result_dir:
        logger.info("Found working driver at %s", exe_path)
        return exe_path

    # Wrong architecture: ...\chromedriver-win32\ — find/download the win64 version
    if "chromedriver-win32" in result_dir:
        win64_dir = result_dir.replace("chromedriver-win32", "chromedriver-win64")
        win64_exe = os.path.join(win64_dir, "chromedriver.exe")
        if os.path.exists(win64_exe):
            logger.info("Found cached win64 driver at %s", win64_exe)
            return win64_exe

        # Download + extract win64 zip
        # Path looks like: C:\...\win64\<version>\chromedriver-win32\...
        version_dir = os.path.dirname(result_dir)  # one level up
        version = os.path.basename(version_dir)
        zip_url = (
            f"https://storage.googleapis.com/chrome-for-testing-public/"
            f"{version}/win64/chromedriver-win64.zip"
        )
        zip_path = os.path.join(version_dir, "chromedriver-win64.zip")
        logger.info("Downloading win64 chromedriver from %s", zip_url)
        urllib.request.urlretrieve(zip_url, zip_path)
        with zipfile.ZipFile(zip_path, "r") as z:
            z.extractall(version_dir)
        os.remove(zip_path)
        logger.info("Extracted win64 chromedriver to %s", win64_exe)
        return win64_exe

    # Unexpected path structure — return what WDM gave us and let Selenium fail loudly
    logger.warning("Unexpected path structure, returning WDM result as-is")
    return wdm_result


def _fetch_with_selenium(url: str) -> str:
    """
    Use a headless Chrome browser (via Selenium) to load the page,
    wait for JS to render, then return the page HTML.
    This handles SPAs and pages that require JavaScript execution.
    """
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options
    from selenium.webdriver.chrome.service import Service
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.common.by import By

    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--window-size=1280,800")
    options.add_argument(
        "user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    )
    options.add_experimental_option("excludeSwitches", ["enable-logging"])

    driver_path = _get_chromedriver_path()
    service = Service(driver_path)
    driver = webdriver.Chrome(service=service, options=options)
    try:
        driver.get(url)
        # Wait up to 20 s for the <body> to contain real content
        WebDriverWait(driver, 20).until(
            lambda d: len(d.find_element(By.TAG_NAME, "body").text.strip()) > 50
        )
        html = driver.page_source
    finally:
        driver.quit()

    return html


async def ingest_url(url: str) -> str:
    """
    Fetch a URL and return its visible text content.

    Strategy:
    1. Try a fast plain HTTP request first.
    2. If the page returns < _MIN_CONTENT characters (JS-rendered SPA),
       fall back to a headless Chrome browser via Selenium.
    """
    # ── Fast path: plain HTTP ──────────────────────────────────────────────
    try:
        async with httpx.AsyncClient(
            follow_redirects=True, timeout=30.0, headers=_HEADERS
        ) as client:
            response = await client.get(url)
            response.raise_for_status()
        text = _extract_text_from_html(response.text)
        logger.info("Plain HTTP scrape yielded %d chars", len(text))
    except Exception as exc:
        logger.warning("Plain HTTP fetch failed (%s), trying Selenium", exc)
        text = ""

    if len(text) >= _MIN_CONTENT:
        return text

    # ── Slow path: headless browser ────────────────────────────────────────
    logger.info("Content too short (%d chars), switching to Selenium headless browser", len(text))
    try:
        html = await asyncio.to_thread(_fetch_with_selenium, url)
        text = _extract_text_from_html(html)
        logger.info("Selenium scrape yielded %d chars", len(text))
    except Exception as exc:
        logger.error("Selenium scrape failed: %s", exc)
        raise RuntimeError(
            f"Could not scrape the page. Plain HTTP and headless browser both failed. "
            f"Last error: {exc}"
        ) from exc

    return text
