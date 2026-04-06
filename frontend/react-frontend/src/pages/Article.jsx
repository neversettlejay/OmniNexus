import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { cmsApi } from '../api/index.js';

export default function Article() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const res = await cmsApi(`/node/article/${id}`);
        setArticle(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [id]);

  if (loading) return <div className="container page"><div className="loading-center"><div className="spinner" /></div></div>;
  if (!article) return <div className="container page"><p>Article not found.</p></div>;

  return (
    <div className="container page fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <Link to="/" className="btn btn-ghost btn-sm mb-6">← Back to Home</Link>
      <h1 style={{ marginBottom: 'var(--space-4)', fontSize: '2.5rem' }}>{article.attributes.title}</h1>
      <p className="text-muted mb-8 text-sm">
        Published: {new Date(article.attributes.created).toLocaleDateString()}
      </p>
      
      <div 
        className="article-content"
        dangerouslySetInnerHTML={{ __html: article.attributes.body?.processed || article.attributes.body?.value }} 
      />

      <style>{`
        .article-content {
          font-size: 1.1rem;
          line-height: 1.8;
          color: var(--text-primary);
        }
        .article-content p { margin-bottom: 1.5em; }
        .article-content img { max-width: 100%; border-radius: var(--radius-md); }
        .article-content h2, .article-content h3 { margin-top: 2em; margin-bottom: 0.5em; }
      `}</style>
    </div>
  );
}
