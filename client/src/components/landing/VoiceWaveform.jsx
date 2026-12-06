import React from 'react';

const BAR_COUNT = 18;

export default function VoiceWaveform() {
  return (
    <div className="ide-wave" aria-hidden="true">
      {Array.from({ length: BAR_COUNT }).map((_, index) => (
        <i key={index} />
      ))}
    </div>
  );
}
