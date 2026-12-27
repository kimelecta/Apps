import React from 'react';
import { PAPER_DIMENSIONS, type PaperSize } from '../utils/pdfGenerator';

interface PaperSizeSelectorProps {
  value: PaperSize;
  onChange: (size: PaperSize) => void;
  orientation: 'Portrait' | 'Landscape';
}

export const PaperSizeSelector: React.FC<PaperSizeSelectorProps> = ({
  value,
  onChange,
  orientation,
}) => {
  return (
    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-300 rounded-md px-2 py-1">
      <label className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
        Kertas:
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as PaperSize)}
        className="text-xs font-semibold text-[#0F2942] bg-transparent focus:outline-none cursor-pointer"
        aria-label="Ukuran Kertas PDF"
      >
        {(Object.keys(PAPER_DIMENSIONS) as PaperSize[]).map((sz) => (
          <option key={sz} value={sz}>
            {PAPER_DIMENSIONS[sz].label}
          </option>
        ))}
      </select>
      <span className="text-[11px] text-slate-500 hidden sm:inline whitespace-nowrap">
        · {orientation}
      </span>
    </div>
  );
};
