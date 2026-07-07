'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Header,
  HeaderName,
  HeaderNavigation,
  HeaderMenuItem,
  HeaderGlobalBar,
  HeaderGlobalAction,
} from '@carbon/react';
import { Upload } from '@carbon/icons-react';

export default function Navbar() {
  const pathname = usePathname();

  return (
    <Header aria-label="BeeOnboard">
      <HeaderName href="/" prefix="">
        🐝 BeeOnboard
      </HeaderName>

      {/* New Hire navigation */}
      <HeaderNavigation aria-label="New hire navigation">
        <HeaderMenuItem
          href="/dashboard"
          isCurrentPage={pathname === '/dashboard'}
        >
          My Dashboard
        </HeaderMenuItem>
        <HeaderMenuItem
          href="/chat"
          isCurrentPage={pathname === '/chat'}
        >
          AI Assistant
        </HeaderMenuItem>
      </HeaderNavigation>

      {/* HR Portal — top-right, visually separated */}
      <HeaderGlobalBar>
        <HeaderGlobalAction
          aria-label="HR Portal — Upload Content"
          tooltipAlignment="end"
          onClick={() => { window.location.href = '/upload'; }}
          isActive={pathname === '/upload'}
        >
          <Upload size={20} />
        </HeaderGlobalAction>
      </HeaderGlobalBar>
    </Header>
  );
}
