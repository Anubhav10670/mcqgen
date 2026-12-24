import React, { useState } from 'react';
import { Send, Loader, FileText, Upload } from 'lucide-react';

interface InputFormProps {
  onSubmit: (text: string, numQuestions: number) => void;
  loading: boolean;
}

const PRESET_COUNTS = [5, 10, 15, 20, 30];

function InputForm({ onSubmit, loading }: InputFormProps) {
  const [text, setText] = useState('');
  const [numQuestions, setNumQuestions] = useState<string>('10');
  const [fileName, setFileName] = useState<string | null>(null);

  const parsedCount = parseInt(numQuestions, 10);
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.min(30, Math.max(1, isNaN(parsedCount) ? 10 : parsedCount));
    if (text.trim()) {
      setNumQuestions(String(n));
      onSubmit(text.trim(), n);
    }
  };

  const handlePDFUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'application/pdf') {
      try {
        setFileName(file.name);
        const fr = new FileReader();
        fr.readAsDataURL(file);
        fr.onload = async () => {
          if (fr.result) {
            const pdf = await window.pdfjsLib.getDocument(fr.result).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const txt = await page.getTextContent();
              const pageText = txt.items.map((s: any) => s.str).join(' ');
              fullText += `Page ${i}:\n${pageText}\n\n`;
            }
            setText(fullText.trim());
          }
        };
      } catch (err) {
        setFileName(null);
        alert('Failed to extract text from PDF. Please try again.');
        console.error(err);
      }
    } else {
      alert('Please select a valid PDF file');
    }
  };

  const handleNumChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '' || /^\d+$/.test(value)) {
      setNumQuestions(value);
    }
  };

  const handleNumBlur = () => {
    const n = parseInt(numQuestions, 10);
    if (isNaN(n) || n < 1) {
      setNumQuestions('1');
    } else if (n > 30) {
      setNumQuestions('30');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Generate MCQ Test</h2>
        <p className="text-sm text-gray-500 mt-1">
          Paste your study material or upload a PDF, choose the question count, and start practicing.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="text" className="block text-sm font-medium text-gray-700">
              Study material
            </label>
            <span className="text-xs text-gray-400">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
            </span>
          </div>
          <textarea
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-48 px-3.5 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-300 focus:border-pink-400 bg-gray-50 text-gray-900 text-sm resize-y outline-none transition"
            placeholder="Paste notes, textbook excerpts, or article text here..."
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Or upload a PDF
          </label>
          <label className="flex items-center justify-between gap-3 px-4 py-3 border border-dashed border-gray-300 rounded-xl bg-gray-50 hover:bg-pink-50/40 hover:border-pink-300 cursor-pointer transition">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-lg bg-pink-100 text-pink-600 shrink-0">
                {fileName ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
              </div>
              <span className="text-sm text-gray-600 truncate">
                {fileName ?? 'Choose a PDF file to extract text'}
              </span>
            </div>
            <span className="text-xs font-medium text-pink-600 shrink-0">Browse</span>
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePDFUpload}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label htmlFor="numQuestions" className="block text-sm font-medium text-gray-700 mb-2">
            Number of questions (1–30)
          </label>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            {PRESET_COUNTS.map((count) => {
              const active = parsedCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setNumQuestions(String(count))}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                    active
                      ? 'bg-pink-500 text-white border-pink-500'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-pink-300 hover:text-pink-600'
                  }`}
                >
                  {count}
                </button>
              );
            })}
            <input
              type="number"
              id="numQuestions"
              value={numQuestions}
              onChange={handleNumChange}
              onBlur={handleNumBlur}
              className="w-20 px-3 py-1.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-pink-300 focus:border-pink-400 bg-gray-50 text-sm text-center outline-none"
              min={1}
              max={30}
              step={1}
              placeholder="10"
              required
            />
          </div>
          <input
            type="range"
            min={1}
            max={30}
            value={isNaN(parsedCount) ? 10 : Math.min(30, Math.max(1, parsedCount))}
            onChange={(e) => setNumQuestions(e.target.value)}
            className="w-full accent-pink-500 cursor-pointer"
            aria-label="Number of questions slider"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="w-full bg-pink-500 text-white py-3 px-4 rounded-xl font-medium hover:bg-pink-600 focus:ring-4 focus:ring-pink-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {loading ? (
            <>
              <Loader className="h-5 w-5 animate-spin" />
              Generating {parsedCount || 10} questions...
            </>
          ) : (
            <>
              <Send className="h-5 w-5" />
              Generate MCQ Test
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default InputForm;
