import { useEffect } from 'react';
import { ContentProvider, useContent } from './content/ContentContext.tsx';
import { EditorProvider, useEditor } from './admin/EditorContext.tsx';
import { AdminBar } from './admin/AdminBar.tsx';
import { PanelHost } from './admin/PanelHost.tsx';
import { cleanAuthParams, signIn, signOut } from './admin/auth.ts';
import { Dashboard } from './ui/Dashboard.tsx';
import { StatusBar } from './ui/StatusBar.tsx';

/** Until the terminal (milestone 5): visit /#login or /#logout. */
function useHashCommands() {
  useEffect(() => {
    const run = () => {
      const h = location.hash;
      if (h !== '#login' && h !== '#logout') return;
      history.replaceState(null, '', location.pathname + location.search);
      void (h === '#login' ? signIn() : signOut());
    };
    run();
    window.addEventListener('hashchange', run);
    return () => window.removeEventListener('hashchange', run);
  }, []);
}

function Shell() {
  const { content, isAdmin, state, error, session } = useContent();
  const { editing, panel } = useEditor();
  const { crt, theme, siteTitle } = content.settings;
  useHashCommands();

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
      {state === 'ready' && <StatusBar />}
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
