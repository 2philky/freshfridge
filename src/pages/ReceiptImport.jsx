import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Camera, FileImage, FileText, Package, Search, Trash2, Upload, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { store } from '@/api/store';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import BottomNav from '@/components/home/BottomNav';
import { KNOWN_RETAILERS, getProductLabel } from '@/lib/productSearch';
import NutritionPanel from '@/components/NutritionPanel';
import { detectReceiptRetailer, resolveReceiptItems } from '@/lib/receiptImport';
import { extractReceiptTextFromFile, getReceiptFileKind } from '@/lib/receiptOcr';

function statusClasses(status) {
  if (status === 'matched') return 'bg-emerald-50 text-emerald-700';
  if (status === 'needs_review') return 'bg-amber-50 text-amber-700';
  return 'bg-slate-100 text-slate-500';
}

function confidenceClasses(confidence) {
  if (confidence === 'high') return 'bg-emerald-50 text-emerald-700';
  if (confidence === 'medium') return 'bg-blue-50 text-blue-700';
  return 'bg-rose-50 text-rose-700';
}

function formatPercent(value) {
  return `${Math.round((value || 0) * 100)}%`;
}

export default function ReceiptImport() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);

  const [receiptText, setReceiptText] = useState('');
  const [retailerFilter, setRetailerFilter] = useState('all');
  const [retailerSelectionMode, setRetailerSelectionMode] = useState('auto');
  const [detectedRetailer, setDetectedRetailer] = useState(null);
  const [analysisResults, setAnalysisResults] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState('');

  const selectedCount = useMemo(
    () => analysisResults.filter((line) => line.selectedCandidateId).length,
    [analysisResults]
  );

  const matchedCount = useMemo(
    () => analysisResults.filter((line) => line.status === 'matched').length,
    [analysisResults]
  );

  const selectedFileKind = useMemo(() => getReceiptFileKind(selectedFile), [selectedFile]);
  const isCameraOpen = Boolean(cameraStream);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = cameraStream || null;
    }
  }, [cameraStream]);


  useEffect(() => () => {
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
    }
  }, [cameraStream]);

  const updateLine = (lineId, updater) => {
    setAnalysisResults((current) =>
      current.map((line) => (line.id === lineId ? updater(line) : line))
    );
  };

  const analyzeReceiptText = async (text, options = {}) => {
    const trimmedReceipt = String(text || '').trim();
    if (!trimmedReceipt) {
      setError('Capture, import, or paste receipt text first so we have something to decode.');
      return [];
    }

    const detection = detectReceiptRetailer(trimmedReceipt);
    const nextMode = options.selectionMode || retailerSelectionMode;
    const effectiveRetailer = options.retailerOverride
      || (nextMode === 'manual' ? retailerFilter : detection?.retailer || 'all');

    setDetectedRetailer(detection);
    if (nextMode === 'auto') {
      setRetailerFilter(effectiveRetailer);
    }

    setError('');
    setIsAnalyzing(true);

    try {
      const nextResults = await resolveReceiptItems(trimmedReceipt, effectiveRetailer);

      if (nextResults.length === 0) {
        setAnalysisResults([]);
        setError('No likely product lines were found. Try a clearer image or adjust the extracted text.');
        return [];
      }

      const withSelections = nextResults.map((line) => ({
        ...line,
        selectedCandidateId: line.status === 'matched' ? (line.candidates[0]?.id || '') : '',
      }));

      setAnalysisResults(withSelections);
      return withSelections;
    } catch {
      setAnalysisResults([]);
      setError('Receipt analysis failed. Please try again with a clearer receipt image or shorter text.');
      return [];
    } finally {
      setIsAnalyzing(false);
    }
  };

  const stopCamera = () => {
    setCameraStream((current) => {
      current?.getTracks().forEach((track) => track.stop());
      return null;
    });

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleAnalyze = async () => {
    await analyzeReceiptText(receiptText);
  };


  const handleExtractText = async (file = selectedFile) => {
    if (!file) {
      setError('Import a receipt image or PDF first.');
      return;
    }

    setError('');
    setIsExtractingText(true);
    setOcrProgress(0);
    setOcrStatus('Sending to AI vision...');

    try {
      const extractedText = await extractReceiptTextFromFile(file, (message) => {
        setOcrStatus(message.status || 'Scanning receipt');
        setOcrProgress(Math.round((message.progress || 0) * 100));
      });

      if (!extractedText) {
        setReceiptText('');
        setAnalysisResults([]);
        setError('The OCR agent could not read text from that file. Try another photo or crop tighter around the receipt.');
        return;
      }

      setReceiptText(extractedText);
      setOcrProgress(100);
      setOcrStatus('Text extracted. Matching products...');
      await analyzeReceiptText(extractedText);
    } catch {
      setReceiptText('');
      setAnalysisResults([]);
      setError('Text extraction failed. Try a clearer image, a smaller PDF, or paste the text manually.');
    } finally {
      setIsExtractingText(false);
    }
  };

  const ingestFile = async (file) => {
    if (!file) return;

    const kind = getReceiptFileKind(file);
    if (kind === 'unsupported') {
      setError('Unsupported file type. Import a receipt image, PDF, or text file.');
      return;
    }

    setError('');
    setSelectedFile(file);
    setReceiptText('');
    setRetailerFilter('all');
    setRetailerSelectionMode('auto');
    setDetectedRetailer(null);
    setAnalysisResults([]);
    setOcrProgress(0);
    setOcrStatus('');

    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return kind === 'image' ? URL.createObjectURL(file) : '';
    });

    await handleExtractText(file);
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelection = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    await ingestFile(file);
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not support live camera capture. Use file import instead.');
      return;
    }

    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1440 },
          height: { ideal: 1920 },
        },
        audio: false,
      });

      setCameraStream(stream);
    } catch {
      setError('Camera access was blocked. You can still import a receipt photo or PDF.');
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;

    if (!video?.videoWidth || !video?.videoHeight) {
      setError('The camera is not ready yet. Give it a second and try again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });

    if (!blob) {
      setError('Photo capture failed. Try again or import a file instead.');
      return;
    }

    const file = new File([blob], `receipt-${Date.now()}.jpg`, { type: 'image/jpeg' });
    stopCamera();
    await ingestFile(file);
  };

  const clearImportedReceipt = () => {
    setSelectedFile(null);
    setReceiptText('');
    setRetailerFilter('all');
    setRetailerSelectionMode('auto');
    setDetectedRetailer(null);
    setAnalysisResults([]);
    setOcrProgress(0);
    setOcrStatus('');
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
  };

  const applyRetailerFilter = async (nextRetailer, selectionMode = 'manual') => {
    setRetailerFilter(nextRetailer);
    setRetailerSelectionMode(selectionMode);

    if (!receiptText.trim()) return;

    await analyzeReceiptText(receiptText, {
      retailerOverride: nextRetailer,
      selectionMode,
    });
  };

  const handleSave = async () => {
    const linesToSave = analysisResults.filter((line) => line.selectedCandidateId);

    if (linesToSave.length === 0) {
      setError('Choose at least one product match before saving.');
      return;
    }

    setError('');
    setIsSaving(true);

    try {
      for (const line of linesToSave) {
        const selectedCandidate = line.candidates.find((candidate) => candidate.id === line.selectedCandidateId);
        if (!selectedCandidate) continue;

        await store.entities.FridgeItem.create({
          name: getProductLabel(selectedCandidate),
          display_name: selectedCandidate.display_name || selectedCandidate.canonical_name || selectedCandidate.name,
          canonical_name: selectedCandidate.canonical_name || selectedCandidate.display_name || selectedCandidate.name,
          matched_food_name: selectedCandidate.matched_food_name || null,
          brand: selectedCandidate.brand || null,
          stores: selectedCandidate.stores || [],
          source: selectedCandidate.source ? `${selectedCandidate.source} (receipt import)` : 'Receipt import',
          image_url: selectedCandidate.image_url || null,
          nutrition_hint: selectedCandidate.nutrition_hint || null,
          nutrition_facts: selectedCandidate.nutrition_facts || null,
          barcode: selectedCandidate.barcode || null,
          retailer_item_id: selectedCandidate.retailer_item_id || line.retailer_item_id || null,
          quantity: Number(line.quantity || selectedCandidate.quantity || 1),
          unit: selectedCandidate.unit || 'pieces',
          category: selectedCandidate.category || 'other',
          expiry_date: selectedCandidate.expiry_date || '',
          added_date: new Date().toISOString().slice(0, 10),
          receipt_line: line.raw_line,
          receipt_query: line.expanded_query || line.query,
          receipt_amount: line.amount || null,
          match_confidence: selectedCandidate.match_confidence || null,
        });
      }

      navigate(createPageUrl('Fridge'));
    } catch {
      setError('Some items could not be saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-md px-5 pb-28 pt-6">
        <div className="mb-8 flex items-center gap-4">
          <Link to={createPageUrl('AddItemsMenu')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Import Receipt
          </h1>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,text/plain"
          className="hidden"
          onChange={handleFileSelection}
        />

        <div className="mb-6 rounded-2xl border border-slate-200/60 bg-white dark:bg-slate-800 dark:border-slate-700/50 p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
              <Camera className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Receipt scanner</h2>
              <p className="text-sm text-slate-500">
                Capture or import a receipt photo. AI reads the text and matches products automatically.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="rounded-2xl bg-blue-600 hover:bg-blue-700"
              onClick={startCamera}
              disabled={isCameraOpen || isExtractingText}
            >
              <Camera className="mr-2 h-4 w-4" />
              {isCameraOpen ? 'Camera open' : 'Open camera'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-2xl"
              onClick={openFilePicker}
              disabled={isExtractingText}
            >
              <Upload className="mr-2 h-4 w-4" />
              Import image or PDF
            </Button>
          </div>

          {isCameraOpen && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[3/4] w-full rounded-xl bg-slate-900 object-cover"
              />
              <div className="mt-4 flex gap-2">
                <Button
                  type="button"
                  className="flex-1 rounded-2xl bg-emerald-600 hover:bg-emerald-700"
                  onClick={capturePhoto}
                >
                  Capture receipt
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-2xl"
                  onClick={stopCamera}
                >
                  Close
                </Button>
              </div>
            </div>
          )}

          {selectedFile && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm">
                    {selectedFileKind === 'pdf' ? <FileText className="h-5 w-5" /> : <FileImage className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-900">{selectedFile.name}</div>
                    <div className="text-sm text-slate-500">
                      {selectedFileKind === 'pdf' ? 'PDF receipt' : selectedFileKind === 'image' ? 'Receipt image' : 'Receipt text file'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearImportedReceipt}
                  className="rounded-xl p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Imported receipt"
                  className="max-h-80 w-full rounded-xl border border-slate-200 object-contain"
                />
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => handleExtractText(selectedFile)}
                  disabled={isExtractingText}
                >
                  <Search className="mr-2 h-4 w-4" />
                  {isExtractingText ? 'Extracting text...' : 'Extract text again'}
                </Button>
              </div>
            </div>
          )}

          {(isExtractingText || ocrStatus) && (
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-700">{ocrStatus || 'Idle'}</span>
                <span className="font-semibold text-slate-500">{ocrProgress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>


        <div className="mb-6 rounded-2xl border border-slate-200/60 bg-white dark:bg-slate-800 dark:border-slate-700/50 p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Receipt text</h2>
              <p className="text-sm text-slate-500">
                AI fills this in automatically. Edit if needed before matching.
              </p>
            </div>
          </div>

          <textarea
            value={receiptText}
            onChange={(event) => setReceiptText(event.target.value)}
            placeholder="Receipt text will appear here after capture or import..."
            className="min-h-44 w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 outline-none transition focus:border-blue-300 focus:bg-white"
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              className="rounded-2xl bg-blue-600 hover:bg-blue-700"
              onClick={handleAnalyze}
              disabled={isAnalyzing || isExtractingText}
            >
              <Search className="mr-2 h-4 w-4" />
              {isAnalyzing ? 'Matching products...' : 'Match products'}
            </Button>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
            {detectedRetailer && (
              <button
                type="button"
                onClick={() => applyRetailerFilter(detectedRetailer.retailer, 'auto')}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  retailerSelectionMode === 'auto'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                Auto: {detectedRetailer.retailer}
              </button>
            )}
            {KNOWN_RETAILERS.map((retailer) => (
              <button
                key={retailer}
                type="button"
                onClick={() => applyRetailerFilter(retailer, 'manual')}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${
                  retailerSelectionMode === 'manual' && retailerFilter === retailer
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {retailer === 'all' ? 'All stores' : retailer}
              </button>
            ))}
          </div>

          {detectedRetailer && (
            <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              {retailerSelectionMode === 'auto'
                ? `Auto-detected retailer: ${detectedRetailer.retailer}. Product matching will use that store automatically.`
                : `Detected retailer: ${detectedRetailer.retailer}. Current matching is using your manual filter override.`}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {analysisResults.length > 0 && (
          <div className="mb-6 rounded-2xl border border-slate-200/60 bg-white dark:bg-slate-800 dark:border-slate-700/50 p-5 shadow-sm">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                {matchedCount} strong matches
              </span>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                {selectedCount} selected to save
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-500">
                {analysisResults.length} item lines detected
              </span>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {analysisResults.map((line) => {
            const selectedCandidate = line.candidates.find((candidate) => candidate.id === line.selectedCandidateId) || null;

            return (
              <div
                key={line.id}
                className="rounded-2xl border border-slate-200/60 bg-white dark:bg-slate-800 dark:border-slate-700/50 p-5 shadow-sm"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-slate-900">{line.query || line.raw_line}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{line.raw_line}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAnalysisResults((current) => current.filter((entry) => entry.id !== line.id))}
                    className="rounded-xl p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mb-4 flex flex-wrap gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${statusClasses(line.status)}`}>
                    {line.status === 'matched' ? 'Matched' : line.status === 'needs_review' ? 'Needs review' : 'Unmatched'}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${confidenceClasses(line.confidence_label)}`}>
                    {line.confidence_label} confidence
                  </span>
                  {line.retailer_item_id ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      Item #{line.retailer_item_id}
                    </span>
                  ) : null}
                  {line.amount ? (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                      ${line.amount.toFixed(2)}
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-500">Quantity</label>
                    <Input
                      value={line.quantity}
                      onChange={(event) => {
                        const nextQuantity = Number(event.target.value || 1);
                        updateLine(line.id, (current) => ({
                          ...current,
                          quantity: Number.isFinite(nextQuantity) && nextQuantity > 0 ? nextQuantity : 1,
                        }));
                      }}
                      className="h-12 rounded-xl"
                      inputMode="numeric"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-500">Product match</label>
                    <select
                      value={line.selectedCandidateId}
                      onChange={(event) => {
                        updateLine(line.id, (current) => ({
                          ...current,
                          selectedCandidateId: event.target.value,
                        }));
                      }}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-600 outline-none"
                    >
                      <option value="">Skip this line</option>
                      {line.candidates.map((candidate) => (
                        <option key={candidate.id} value={candidate.id}>
                          {getProductLabel(candidate)} · {formatPercent(candidate.match_confidence)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedCandidate ? (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <div className="flex items-start gap-3">
                      {selectedCandidate.image_url ? (
                        <img
                          src={selectedCandidate.image_url}
                          alt={getProductLabel(selectedCandidate)}
                          className="h-20 w-20 flex-shrink-0 rounded-2xl border border-slate-100 bg-white object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
                          <Package className="h-7 w-7 text-slate-400" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        {selectedCandidate.brand && (
                          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                            {selectedCandidate.brand}
                          </div>
                        )}
                        <div className="font-semibold text-slate-900 leading-tight">
                          {selectedCandidate.display_name || selectedCandidate.name}
                        </div>
                        {selectedCandidate.size && (
                          <div className="text-sm text-slate-500">{selectedCandidate.size}</div>
                        )}

                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {selectedCandidate.source && (
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              {selectedCandidate.source}
                            </span>
                          )}
                          {(selectedCandidate.retailer_item_id || line.retailer_item_id) && (
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              #{selectedCandidate.retailer_item_id || line.retailer_item_id}
                            </span>
                          )}
                        </div>

                        <NutritionPanel
                          nutritionFacts={selectedCandidate.nutrition_facts}
                          nutritionHint={selectedCandidate.nutrition_hint}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    No product will be saved for this line.
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {analysisResults.length > 0 && (
          <Button
            type="button"
            className="mt-6 h-14 w-full rounded-2xl bg-blue-600 text-base font-semibold text-white hover:bg-blue-700"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : `Add ${selectedCount} item${selectedCount === 1 ? '' : 's'} to Fridge`}
          </Button>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
