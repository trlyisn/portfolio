import ReactMarkdown, { type Components } from 'react-markdown';
import { isExternal, safeUrl } from './util.ts';

/**
 * Terminal-flavoured markdown. Raw HTML in the source is ignored by
 * react-markdown, and every href goes through safeUrl.
 */
const components: Components = {
  h1: ({ children }) => <h3 className="md-h"><span className="dim"># </span>{children}</h3>,
  h2: ({ children }) => <h4 className="md-h"><span className="dim">## </span>{children}</h4>,
  h3: ({ children }) => <h5 className="md-h"><span className="dim">### </span>{children}</h5>,
  a: ({ href, children }) => {
    const url = safeUrl(href ?? '');
    return (
      <a href={url} {...(isExternal(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        [{children}]
      </a>
    );
  },
  img: ({ alt }) => <span className="dim">[img: {alt}]</span>,
};

export function Markdown({ source }: { source: string }) {
  return (
    <div className="md">
      <ReactMarkdown components={components} skipHtml>
        {source}
      </ReactMarkdown>
    </div>
  );
}
