import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FlipHorizontal2,
  Gauge,
  Grid,
  Music,
  Play,
  Radio,
  Scissors,
  Sliders,
  Sparkles,
  Timer,
  Type,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { AppRoute } from '../types/tiknp';
import { DEMO_VIDEO_URL, getGenreCoverUrl, MUSIC_TRACKS } from '../data/seedData';
import { useTikNp } from '../context/TikNpContext';
import { getFilterCssClass } from '../components/CommonComponents';

const FILTER_PRESETS = ['Original', 'Himalayan Crisp', 'Kathmandu Neon', 'Warm Chiya', 'Monochrome'];
const GENRE_OPTIONS = ['lifestyle', 'travel', 'food', 'music', 'comedy', 'gaming', 'sports', 'technology', 'fashion'];
const QUICK_TAGS = ['#Pokhara', '#Kathmandu', '#NepalTravel', '#MomoHunt', '#Sarangi', '#ChiyaTime'];

const CREATOR_TEMPLATES = [
  { id: 'tpl1', title: 'Phewa Sunrise Reel', genre: 'travel', filter: 'Himalayan Crisp', soundId: 'm1', text: 'Pokhara Mornings' },
  { id: 'tpl2', title: 'Patan Momo Review', genre: 'food', filter: 'Warm Chiya', soundId: 'm2', text: 'Best Jhol Momo' },
  { id: 'tpl3', title: 'Kathmandu Neon Night', genre: 'music', filter: 'Kathmandu Neon', soundId: 'm4', text: 'Thamel After Dark' },
  { id: 'tpl4', title: 'Mustang Ride Recap', genre: 'travel', filter: 'Original', soundId: 'm3', text: 'Upper Mustang' },
];

export const CreateScreen: React.FC<{
  initialSoundId?: string;
  onNavigate: (route: AppRoute) => void;
}> = ({ initialSoundId, onNavigate }) => {
  const { publishOrSavePost, showMessage } = useTikNp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [captureTab, setCaptureTab] = useState<'camera' | 'template'>('camera');
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string>(DEMO_VIDEO_URL);
  const [cameraActive, setCameraActive] = useState(false);
  const [mirrored, setMirrored] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timerSec, setTimerSec] = useState<0 | 3 | 10>(0);
  const [durationLimit, setDurationLimit] = useState<15 | 30 | 60>(15);
  const [showGrid, setShowGrid] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'sound' | 'filters' | 'text'>('none');

  const [speed, setSpeed] = useState<0.5 | 1 | 1.5 | 2>(1);
  const [filterPreset, setFilterPreset] = useState<string>('Original');
  const [textOverlay, setTextOverlay] = useState('');
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(15);
  const [soundMix, setSoundMix] = useState(75);
  const [selectedSoundId, setSelectedSoundId] = useState<string>(initialSoundId ?? MUSIC_TRACKS[0].id);

  const [caption, setCaption] = useState('');
  const [hashtagsText, setHashtagsText] = useState('#Kathmandu #TikNP');
  const [genreKey, setGenreKey] = useState('lifestyle');
  const [visibility, setVisibility] = useState<'Public' | 'Friends' | 'Private'>('Public');
  const [allowComments, setAllowComments] = useState(true);
  const [allowDuets, setAllowDuets] = useState(true);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedTrack = MUSIC_TRACKS.find((t) => t.id === selectedSoundId) ?? MUSIC_TRACKS[0];

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (previewVideoRef.current) {
      previewVideoRef.current.playbackRate = speed;
    }
  }, [speed, step]);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      showMessage('Camera unavailable — tap Shutter or Upload to edit a clip');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          liveVideoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      showMessage('Camera permission declined — Sample Clip ready in viewfinder');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
    setIsRecording(false);
  };

  const beginRecording = () => {
    if (!streamRef.current) {
      setSelectedVideoUrl(DEMO_VIDEO_URL);
      setStep(2);
      return;
    }
    const chunks: BlobPart[] = [];
    try {
      const recorder = new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (blob.size > 0) {
          setSelectedVideoUrl(URL.createObjectURL(blob));
        }
        setIsRecording(false);
        stopCamera();
        setStep(2);
      };
      recorder.start();
      setIsRecording(true);
    } catch {
      setStep(2);
    }
  };

  const handleCaptureClick = () => {
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }
    if (!cameraActive) {
      setSelectedVideoUrl(DEMO_VIDEO_URL);
      setStep(2);
      return;
    }
    if (timerSec === 0) {
      beginRecording();
      return;
    }
    setCountdown(timerSec);
    let left: number = timerSec;
    const interval = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        window.clearInterval(interval);
        setCountdown(null);
        beginRecording();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setSelectedVideoUrl(objectUrl);
    stopCamera();
    setStep(2);
    showMessage(`Loaded ${file.name}`);
  };

  const cycleSpeed = () => {
    const speeds: (0.5 | 1 | 1.5 | 2)[] = [0.5, 1, 1.5, 2];
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    showMessage(`Speed set to ${next}x`);
  };

  const cycleTimer = () => {
    const timers: (0 | 3 | 10)[] = [0, 3, 10];
    const next = timers[(timers.indexOf(timerSec) + 1) % timers.length];
    setTimerSec(next);
    showMessage(next === 0 ? 'Timer off' : `Countdown timer: ${next}s`);
  };

  const applyTemplate = (tpl: (typeof CREATOR_TEMPLATES)[number]) => {
    setGenreKey(tpl.genre);
    setFilterPreset(tpl.filter);
    setSelectedSoundId(tpl.soundId);
    setTextOverlay(tpl.text);
    setSelectedVideoUrl(DEMO_VIDEO_URL);
    setStep(2);
    showMessage(`Applied "${tpl.title}" template`);
  };

  const handlePublish = (asDraft: boolean) => {
    const parsedTags = hashtagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    publishOrSavePost({
      caption,
      hashtags: parsedTags,
      soundTitle: selectedTrack.title,
      soundArtist: selectedTrack.artist,
      genreKey,
      visibility,
      durationSec: Math.max(5, trimEnd - trimStart),
      videoUri: selectedVideoUrl,
      filterPreset,
      textOverlay: textOverlay.trim() || undefined,
      isDraft: asDraft,
    });
    onNavigate({ name: asDraft ? 'Profile' : 'Home' });
  };

  return (
    <div className="h-full w-full bg-black flex flex-col items-center justify-center overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* STEP 1: TIKTOK CREATE SHORT CAMERA STUDIO */}
      {step === 1 && (
        <div className="w-full h-full max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-center lg:gap-8 lg:px-6">
          {/* Full-Bleed Vertical Viewfinder (matches TikTok Create Short Mockup) */}
          <div className="relative w-full max-w-[440px] h-full lg:h-[calc(100%-24px)] bg-[#0A0A0F] lg:rounded-3xl lg:border lg:border-white/15 overflow-hidden shadow-2xl">
            {cameraActive ? (
              <video
                ref={liveVideoRef}
                muted
                playsInline
                className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''} ${getFilterCssClass(filterPreset)}`}
              />
            ) : (
              <img
                src={getGenreCoverUrl(genreKey)}
                alt="Camera viewfinder"
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover opacity-80 ${getFilterCssClass(filterPreset)}`}
              />
            )}

            {/* Scrims */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/55 via-transparent to-black/85" />

            {/* Composition Grid */}
            {showGrid && (
              <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>
            )}

            {/* Live Text Overlay Preview */}
            {textOverlay && (
              <div className="absolute inset-x-6 top-1/3 z-10 flex justify-center pointer-events-none">
                <span className="px-4 py-2 rounded-xl bg-black/65 text-white font-display font-bold text-lg text-center border border-white/20">
                  {textOverlay}
                </span>
              </div>
            )}

            {/* Countdown Overlay */}
            {countdown !== null && (
              <div className="absolute inset-0 z-40 bg-black/55 flex items-center justify-center">
                <span className="font-display text-8xl font-extrabold text-white animate-ping">
                  {countdown}
                </span>
              </div>
            )}

            {/* Top Bar: [X] --- [♪ Add sound] --- [Cam] */}
            <div className="absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-4">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onNavigate({ name: 'Home' });
                }}
                aria-label="Close camera"
                className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
              >
                <X size={20} />
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer(activeDrawer === 'sound' ? 'none' : 'sound')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-xs font-bold hover:border-[#25F4EE] transition-colors cursor-pointer max-w-[200px]"
              >
                <Music size={14} className="text-[#25F4EE] shrink-0" />
                <span className="truncate">{selectedTrack.title}</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-3 py-1.5 rounded-full bg-[#F23868] text-white text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Next
              </button>
            </div>

            {/* Right Floating Tool Rail (Flip, Speed, Filters, Timer, Grid, Text) */}
            <div className="absolute right-3 top-20 z-30 flex flex-col items-center gap-3.5 text-white">
              <button
                type="button"
                onClick={() => (cameraActive ? setMirrored((m) => !m) : startCamera())}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  {cameraActive ? <FlipHorizontal2 size={18} /> : <Camera size={18} />}
                </span>
                <span className="text-[10px] font-semibold drop-shadow">
                  {cameraActive ? 'Flip' : 'Cam'}
                </span>
              </button>

              <button
                type="button"
                onClick={cycleSpeed}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  <Gauge size={18} className={speed !== 1 ? 'text-[#25F4EE]' : ''} />
                </span>
                <span className="text-[10px] font-semibold font-mono-num drop-shadow">{speed}x</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer(activeDrawer === 'filters' ? 'none' : 'filters')}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  <Wand2 size={18} className={filterPreset !== 'Original' ? 'text-[#FFD166]' : ''} />
                </span>
                <span className="text-[10px] font-semibold drop-shadow">Filters</span>
              </button>

              <button
                type="button"
                onClick={cycleTimer}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  <Timer size={18} className={timerSec > 0 ? 'text-[#F23868]' : ''} />
                </span>
                <span className="text-[10px] font-semibold font-mono-num drop-shadow">
                  {timerSec === 0 ? 'Timer' : `${timerSec}s`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  <Grid size={18} className={showGrid ? 'text-[#25F4EE]' : ''} />
                </span>
                <span className="text-[10px] font-semibold drop-shadow">Grid</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDrawer(activeDrawer === 'text' ? 'none' : 'text')}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center group-hover:bg-black/70">
                  <Type size={18} className={textOverlay ? 'text-[#FFD166]' : ''} />
                </span>
                <span className="text-[10px] font-semibold drop-shadow">Text</span>
              </button>
            </div>

            {/* Template Overlay Grid when Template tab selected */}
            {captureTab === 'template' && (
              <div className="absolute inset-x-4 top-20 bottom-44 z-20 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 p-4 flex flex-col justify-between overflow-y-auto">
                <div>
                  <h3 className="font-display font-bold text-sm text-white">
                    Nepal Quick Templates
                  </h3>
                  <p className="text-[11px] text-white/70 mt-0.5">
                    Pick a preset look, sound, and overlay text
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 my-3">
                  {CREATOR_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="relative aspect-[4/3] rounded-xl overflow-hidden border border-white/20 text-left cursor-pointer group"
                    >
                      <img
                        src={getGenreCoverUrl(tpl.genre)}
                        alt={tpl.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                      <div className="absolute bottom-2 inset-x-2 text-white">
                        <div className="text-xs font-bold leading-tight">{tpl.title}</div>
                        <div className="text-[10px] text-[#25F4EE]">{tpl.filter}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Inline Drawers (Sound / Filters / Text) */}
            {activeDrawer !== 'none' && (
              <div className="absolute inset-x-3 bottom-44 z-40 rounded-2xl bg-[#14141C]/95 backdrop-blur-md border border-white/15 p-3.5 text-white space-y-2.5 shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    {activeDrawer === 'sound' && 'Select Trending Nepal Sound'}
                    {activeDrawer === 'filters' && 'Visual LUT Filter'}
                    {activeDrawer === 'text' && 'Add Text Overlay'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('none')}
                    className="text-white/70 hover:text-white cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                {activeDrawer === 'sound' && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {MUSIC_TRACKS.map((track) => (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          setSelectedSoundId(track.id);
                          setActiveDrawer('none');
                        }}
                        className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left text-xs cursor-pointer ${
                          track.id === selectedSoundId
                            ? 'bg-[#25F4EE]/20 text-[#25F4EE] font-bold'
                            : 'bg-white/5 text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">
                          {track.title} — {track.artist}
                        </span>
                        <span className="font-mono-num text-[10px] opacity-80">
                          {track.durationSec}s
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'filters' && (
                  <div className="flex flex-wrap gap-1.5">
                    {FILTER_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFilterPreset(preset)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                          filterPreset === preset
                            ? 'bg-[#F23868] text-white'
                            : 'bg-white/10 text-white/80'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}

                {activeDrawer === 'text' && (
                  <input
                    type="text"
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="Type overlay caption..."
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/20 text-xs text-white focus:outline-none focus:border-[#25F4EE]"
                  />
                )}
              </div>
            )}

            {/* Bottom Capture Deck (Durations + Effects/Shutter/Upload + Camera/Template/LIVE) */}
            <div className="absolute bottom-0 inset-x-0 z-30 pb-5 pt-4 px-5 flex flex-col items-center gap-3.5 text-white">
              {/* Duration Selector */}
              <div className="flex items-center gap-4 text-xs font-bold">
                {([60, 30, 15] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDurationLimit(d);
                      setTrimEnd(d);
                    }}
                    className={`px-2.5 py-1 rounded-full font-mono-num transition-colors cursor-pointer ${
                      durationLimit === d
                        ? 'bg-white/20 text-white'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {d}s
                  </button>
                ))}
              </div>

              {/* Capture Row: Effects/Sample — Red Shutter — Upload */}
              <div className="w-full flex items-center justify-around">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVideoUrl(DEMO_VIDEO_URL);
                    setStep(2);
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Sparkles size={18} className="text-[#FFD166]" />
                  </span>
                  <span className="text-[11px] font-semibold">Sample</span>
                </button>

                <button
                  type="button"
                  onClick={handleCaptureClick}
                  aria-label={isRecording ? 'Stop recording' : 'Record short video'}
                  className="w-20 h-20 rounded-full border-4 border-white/90 p-1.5 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                >
                  <span
                    className={`transition-all ${
                      isRecording
                        ? 'w-8 h-8 rounded-lg bg-[#EF4444]'
                        : 'w-full h-full rounded-full bg-[#F23868]'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-1 cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Upload size={18} />
                  </span>
                  <span className="text-[11px] font-semibold">Upload</span>
                </button>
              </div>

              {/* Bottom Mode Tabs: Camera | Template | LIVE */}
              <div className="flex items-center gap-6 text-xs font-bold pt-1">
                <button
                  type="button"
                  onClick={() => setCaptureTab('camera')}
                  className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                    captureTab === 'camera'
                      ? 'border-white text-white'
                      : 'border-transparent text-white/55 hover:text-white'
                  }`}
                >
                  Camera
                </button>
                <button
                  type="button"
                  onClick={() => setCaptureTab('template')}
                  className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                    captureTab === 'template'
                      ? 'border-white text-white'
                      : 'border-transparent text-white/55 hover:text-white'
                  }`}
                >
                  Template
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onNavigate({ name: 'GoLivePreview' });
                  }}
                  className="pb-1 border-b-2 border-transparent text-white/75 hover:text-[#F23868] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Radio size={12} className="text-[#F23868]" /> LIVE
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Companion Panel so 1440px screen has helpful studio info without crowding the viewfinder */}
          <div className="hidden lg:flex flex-col w-80 rounded-3xl bg-[#14141C] border border-white/10 p-5 text-white space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold">TikNP Short Studio</h2>
              <p className="text-xs text-white/65 mt-1">
                Capture directly with your webcam, upload a clip from disk, or apply a Nepal template.
              </p>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-2 border-b border-white/10">
                <span className="text-white/60">Soundtrack</span>
                <span className="font-semibold text-[#25F4EE] truncate max-w-[150px]">{selectedTrack.title}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/10">
                <span className="text-white/60">Filter Preset</span>
                <span className="font-semibold">{filterPreset}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/10">
                <span className="text-white/60">Clip Limit</span>
                <span className="font-mono-num font-semibold">{durationLimit}s</span>
              </div>
            </div>
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera size={14} /> {cameraActive ? 'Disable Webcam' : 'Enable Webcam'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedVideoUrl(DEMO_VIDEO_URL);
                setStep(2);
              }}
              className="w-full py-2.5 rounded-full bg-[#F23868] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play size={14} /> Continue to Editor →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: EDIT & SOUND */}
      {step === 2 && (
        <div className="w-full h-full overflow-y-auto px-4 py-6 pb-24">
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="flex items-center justify-between text-white">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-full bg-white/10 text-xs font-bold cursor-pointer"
              >
                ← Back to Camera
              </button>
              <span className="font-display font-bold text-base">Edit & Sound</span>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2 rounded-full bg-[#F23868] text-white text-xs font-bold cursor-pointer"
              >
                Next →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[360px_1fr] gap-6 items-start">
              <div className="relative aspect-[9/16] max-h-[560px] w-full mx-auto rounded-3xl overflow-hidden bg-black border border-white/15 shadow-2xl">
                <video
                  ref={previewVideoRef}
                  src={selectedVideoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${getFilterCssClass(filterPreset)}`}
                />
                {textOverlay && (
                  <div className="absolute inset-x-4 top-1/3 flex justify-center pointer-events-none">
                    <span className="px-4 py-2 rounded-xl bg-black/65 text-white font-display font-bold text-lg text-center border border-white/20">
                      {textOverlay}
                    </span>
                  </div>
                )}
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs text-white">
                  <span className="px-2.5 py-1 rounded-full bg-black/60">{filterPreset}</span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 font-mono-num">{speed}x</span>
                </div>
              </div>

              <div className="rounded-3xl bg-[#14141C] border border-white/10 p-5 space-y-5 text-white">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/70 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#FFD166]" /> Nepal Visual LUT Filter
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {FILTER_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFilterPreset(preset)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          filterPreset === preset
                            ? 'border-[#F23868] bg-[#F23868]/20 text-white'
                            : 'border-white/15 bg-black/40 text-white/75'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/70 flex items-center gap-1.5">
                    <Sliders size={14} /> Playback Speed
                  </label>
                  <div className="flex gap-2">
                    {([0.5, 1, 1.5, 2] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeed(sp)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono-num border cursor-pointer ${
                          speed === sp
                            ? 'border-[#F23868] bg-[#F23868]/20 text-white'
                            : 'border-white/15 bg-black/40 text-white/75'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/70 flex items-center gap-1.5">
                    <Type size={14} /> Text Sticker Overlay
                  </label>
                  <input
                    type="text"
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="e.g. Good morning Pokhara! 🏔️"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#F23868]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-white/70 flex items-center gap-1">
                      <Scissors size={13} /> Trim Start ({trimStart}s)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={trimStart}
                      onChange={(e) => setTrimStart(Math.min(Number(e.target.value), trimEnd - 3))}
                      className="w-full mt-2 accent-[#F23868]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-white/70">
                      Trim End ({trimEnd}s)
                    </label>
                    <input
                      type="range"
                      min={5}
                      max={durationLimit}
                      value={trimEnd}
                      onChange={(e) => setTrimEnd(Math.max(Number(e.target.value), trimStart + 3))}
                      className="w-full mt-2 accent-[#25F4EE]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white/70 flex items-center gap-1.5">
                      <Music size={14} className="text-[#25F4EE]" /> Soundtrack
                    </span>
                    <span className="font-mono-num text-white/70">Mix {soundMix}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={soundMix}
                    onChange={(e) => setSoundMix(Number(e.target.value))}
                    className="w-full accent-[#25F4EE]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {MUSIC_TRACKS.map((track) => {
                      const active = track.id === selectedSoundId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => setSelectedSoundId(track.id)}
                          className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'border-[#25F4EE] bg-[#25F4EE]/15'
                              : 'border-white/15 bg-black/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{track.title}</div>
                            <div className="text-[11px] text-white/65 truncate">{track.artist}</div>
                          </div>
                          {active && <Check size={14} className="text-[#25F4EE] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: DETAILS & PUBLISH */}
      {step === 3 && (
        <div className="w-full h-full overflow-y-auto px-4 py-6 pb-24">
          <div className="max-w-3xl mx-auto rounded-3xl bg-[#14141C] border border-white/10 p-6 space-y-5 text-white">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-full bg-white/10 text-xs font-bold cursor-pointer"
              >
                ← Back to Edit
              </button>
              <h2 className="font-display text-lg font-bold">Post Video</h2>
              <span className="text-xs text-[#25F4EE] font-mono-num">{trimEnd - trimStart}s</span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={getGenreCoverUrl(genreKey)}
                alt="Cover preview"
                referrerPolicy="no-referrer"
                className={`w-20 h-28 rounded-2xl object-cover border border-white/15 ${getFilterCssClass(filterPreset)}`}
              />
              <div className="flex-1 space-y-1.5">
                <div className="text-xs font-semibold text-[#25F4EE]">
                  {selectedTrack.title} • {filterPreset}
                </div>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Describe your Nepal video moment..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#F23868]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-white/70">Hashtags</label>
              <input
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-[#F23868]"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setHashtagsText((prev) => (prev.includes(tag) ? prev : `${prev} ${tag}`.trim()))
                    }
                    className="px-2.5 py-1 rounded-full bg-black/50 border border-white/15 text-xs text-[#25F4EE] font-semibold cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Genre Cover Category
                </label>
                <select
                  value={genreKey}
                  onChange={(e) => setGenreKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white capitalize"
                >
                  {GENRE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5">
                  Who Can View
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Public', 'Friends', 'Private'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVisibility(v)}
                      className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        visibility === v
                          ? 'border-[#F23868] bg-[#F23868]/20 text-white'
                          : 'border-white/15 bg-black/40 text-white/70'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-black/40 border border-white/15 cursor-pointer">
                <span className="text-xs font-semibold">Allow Comments</span>
                <input
                  type="checkbox"
                  checked={allowComments}
                  onChange={(e) => setAllowComments(e.target.checked)}
                  className="accent-[#F23868]"
                />
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-black/40 border border-white/15 cursor-pointer">
                <span className="text-xs font-semibold">Allow Duets & Stitch</span>
                <input
                  type="checkbox"
                  checked={allowDuets}
                  onChange={(e) => setAllowDuets(e.target.checked)}
                  className="accent-[#F23868]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => handlePublish(true)}
                className="px-5 py-2.5 rounded-full border border-white/20 bg-white/5 text-xs font-bold text-white cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handlePublish(false)}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#F23868] to-[#FF7B54] text-white text-xs font-bold shadow-lg cursor-pointer"
              >
                Publish Video
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
