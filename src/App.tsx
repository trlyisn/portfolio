import { useCallback, useEffect, useState } from 'react';
import { ContentProvider, useContent } from './content/ContentContext.tsx';
import { EditorProvider, useEditor } from './admin/EditorContext.tsx';
import { AdminBar } from './admin/AdminBar.tsx';
import { PanelHost } from './admin/PanelHost.tsx';
import { cleanAuthParams } from './admin/auth.ts';
import { Terminal, useTerminalHotkey } from './terminal/Terminal.tsx';
import { Dashboard } from './ui/Dashboard.tsx';
import { StatusBar } from './ui/StatusBar.tsx';

function Shell() {
  const { content, isAdmin, state, error, session } = useContent();
  const { editing, panel } = useEditor();
  const { crt, theme, siteTitle } = content.settings;
  const [termOpen, setTermOpen] = useState(false);
  const toggleTerm = useCallback(() => setTermOpen((o) => !o), []);
  useTerminalHotkey(toggleTerm);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.crt = crt;
    root.dataset.theme = theme;
    document.title = siteTitle;
  }, [crt, theme, siteTitle]);

  useEffect(() => {
    if (session) cleanAuthParams();
  }, [session]);

  return (
    <div className={`app${editing ? ' is-editing' : ''}${panel ? ' has-panel' : ''}`}>
      <a className="skip" href="#main">skip to content</a>
      <header className="topbar">
        <span className="dim">
          {isAdmin ? 'root' : 'guest'}@{siteTitle}:~$
        </span>
        <span className="cursor" aria-hidden="true">█</span>
      </header>
      <AdminBar />
      <main id="main">
        {state === 'loading' && <p className="dim boot">loading…</p>}
        {state === 'error' && (
          <p className="boot" role="alert">
            <span className="dim">error:</span> could not load content ({error}). try again in a moment.
          </p>
        )}
        {state === 'ready' && <Dashboard />}
      </main>
      <PanelHost />
      {state === 'ready' && <Terminal open={termOpen} onClose={() => setTermOpen(false)} />}
      {state === 'ready' && <StatusBar terminalOpen={termOpen} onTerminal={toggleTerm} />}
    </div>
  );
}

export function App() {
  return (
    <ContentProvider>
      <EditorProvider>
        <Shell />
      </EditorProvider>
    </ContentProvider>
  );
}
