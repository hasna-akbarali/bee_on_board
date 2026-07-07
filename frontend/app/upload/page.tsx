'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Tabs,
  Tab,
  TabList,
  TabPanels,
  TabPanel,
  TextInput,
  FileUploader,
  Button,
  InlineNotification,
  Loading,
} from '@carbon/react';
import { Upload, Link as LinkIcon, ArrowRight } from '@carbon/icons-react';
import { ingestPdf, ingestUrl } from '@/lib/api';
import styles from './page.module.css';

interface IngestResult {
  session_id: string;
  task_count: number;
  message: string;
}

export default function UploadPage() {
  const [sessionNamePdf, setSessionNamePdf] = useState('');
  const [sessionNameUrl, setSessionNameUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<IngestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetState() {
    setResult(null);
    setError(null);
  }

  async function handlePdfSubmit() {
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }
    if (!sessionNamePdf.trim()) {
      setError('Please enter a session name.');
      return;
    }
    resetState();
    setLoading(true);
    try {
      const data = await ingestPdf(file, sessionNamePdf.trim());
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleUrlSubmit() {
    if (!url.trim()) {
      setError('Please enter a URL.');
      return;
    }
    if (!sessionNameUrl.trim()) {
      setError('Please enter a session name.');
      return;
    }
    resetState();
    setLoading(true);
    try {
      const data = await ingestUrl(url.trim(), sessionNameUrl.trim());
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch URL content. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container">
      <div className={styles.pageHeader}>
        <div className={styles.badge}>
          <Upload size={14} />
          HR Portal
        </div>
        <h1 className={styles.pageTitle}>Upload Onboarding Content</h1>
        <p className={styles.pageSubtitle}>
          Add onboarding materials — PDFs or web pages — for AI-powered task extraction and indexing.
        </p>
      </div>

      <Tabs>
        <TabList aria-label="Upload method tabs">
          <Tab renderIcon={Upload}>Upload PDF</Tab>
          <Tab renderIcon={LinkIcon}>Add URL</Tab>
        </TabList>

        <TabPanels>
          {/* PDF Tab */}
          <TabPanel>
            <div className={styles.tabContent}>
              <div className={styles.formGroup}>
                <TextInput
                  id="pdf-session-name"
                  labelText="Session Name"
                  placeholder="e.g. Software Engineer Onboarding"
                  value={sessionNamePdf}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSessionNamePdf(e.target.value)
                  }
                  disabled={loading}
                />
                <FileUploader
                  id="pdf-uploader"
                  labelTitle="Upload PDF"
                  labelDescription="Drag and drop or click to upload"
                  accept={['.pdf']}
                  buttonLabel="Select PDF"
                  filenameStatus="edit"
                  onChange={(event: React.SyntheticEvent<HTMLElement>) => {
                      const input = event.target as HTMLInputElement;
                      if (input.files && input.files.length > 0) {
                        setFile(input.files[0]);
                      }
                    }}
                />
                <Button
                  className={styles.submitButton}
                  kind="primary"
                  renderIcon={ArrowRight}
                  onClick={handlePdfSubmit}
                  disabled={loading}
                >
                  Process &amp; Extract Tasks
                </Button>
              </div>
            </div>
          </TabPanel>

          {/* URL Tab */}
          <TabPanel>
            <div className={styles.tabContent}>
              <div className={styles.formGroup}>
                <TextInput
                  id="url-session-name"
                  labelText="Session Name"
                  placeholder="e.g. Software Engineer Onboarding"
                  value={sessionNameUrl}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSessionNameUrl(e.target.value)
                  }
                  disabled={loading}
                />
                <TextInput
                  id="onboarding-url"
                  labelText="Onboarding URL"
                  placeholder="https://w3.ibm.com/onboarding/..."
                  value={url}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setUrl(e.target.value)
                  }
                  disabled={loading}
                />
                <Button
                  className={styles.submitButton}
                  kind="primary"
                  renderIcon={ArrowRight}
                  onClick={handleUrlSubmit}
                  disabled={loading}
                >
                  Fetch &amp; Extract Tasks
                </Button>
              </div>
            </div>
          </TabPanel>
        </TabPanels>
      </Tabs>

      {/* Loading indicator */}
      {loading && (
        <div className={styles.loadingWrapper}>
          <Loading small withOverlay={false} description="Processing content..." />
          <span>AI is analyzing your content and extracting tasks...</span>
        </div>
      )}

      {/* Success notification */}
      {result && !loading && (
        <div className={styles.notificationWrapper}>
          <InlineNotification
            kind="success"
            title="Content processed successfully!"
            subtitle={`Extracted ${result.task_count} tasks. Session ID: ${result.session_id}`}
            hideCloseButton={false}
            onClose={() => setResult(null)}
          />
          <div className={styles.resultCard}>
            <p className={styles.resultTitle}>✅ {result.task_count} tasks extracted</p>
            <p className={styles.resultText}>{result.message}</p>
            <Link href="/dashboard" className={styles.resultLink}>
              View tasks in Dashboard →
            </Link>
          </div>
        </div>
      )}

      {/* Error notification */}
      {error && !loading && (
        <div className={styles.notificationWrapper}>
          <InlineNotification
            kind="error"
            title="Error processing content"
            subtitle={error}
            hideCloseButton={false}
            onClose={() => setError(null)}
          />
        </div>
      )}
    </div>
  );
}
