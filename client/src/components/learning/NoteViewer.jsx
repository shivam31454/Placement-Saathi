import React from 'react';
import ReactMarkdown from 'react-markdown';

const NoteViewer = ({ content }) => {
  return (
    <div className="prose-ide">
      <ReactMarkdown>{content || ''}</ReactMarkdown>
    </div>
  );
};

export default NoteViewer;
