import type {
  ResolutionPresetOption,
  ResolutionMultiplierOption,
  FrameratePresetOption,
  FramerateMultiplierOption,
  UpscalingModelConfiguration,
  VideoSplitCountOption,
  EnhancementJobStatusStyleConfiguration,
  VideoEnhancementJobStatus,
  DefaultEnhancementConfigurationState,
} from '@/types/video-enhancement-types';

export const SUPPORTED_VIDEO_FILE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.mkv', '.mp4', '.avi', '.webm', '.mov', '.m4v',
]);

export const VIDEO2X_EXECUTABLE_PATH = String.raw`C:\tools\video2x\video2x.exe`;

export const TEMPORARY_PROCESSING_DIRECTORY_NAME = 'temp_processing';

export const APPLICATION_STATE_FILE_NAME = 'application-state.json';

export const RESOLUTION_SELECTION_MODE_OPTIONS = [
  { value: 'keep_original' as const, label: 'Manter original' },
  { value: 'multiplier' as const, label: 'Multiplicador' },
  { value: 'preset' as const, label: 'Preset' },
  { value: 'custom_dimensions' as const, label: 'Customizada' },
];

export const FRAMERATE_SELECTION_MODE_OPTIONS = [
  { value: 'keep_original' as const, label: 'Manter original' },
  { value: 'multiplier' as const, label: 'Multiplicador' },
  { value: 'preset' as const, label: 'Preset' },
  { value: 'custom_framerate' as const, label: 'Customizado' },
];

export const RESOLUTION_PRESET_OPTIONS: ResolutionPresetOption[] = [
  { presetValue: '1280x720', presetDisplayLabel: '720p', presetWidthPixels: 1280, presetHeightPixels: 720 },
  { presetValue: '1920x1080', presetDisplayLabel: '1080p', presetWidthPixels: 1920, presetHeightPixels: 1080 },
  { presetValue: '2560x1440', presetDisplayLabel: '1440p', presetWidthPixels: 2560, presetHeightPixels: 1440 },
  { presetValue: '3840x2160', presetDisplayLabel: '4K', presetWidthPixels: 3840, presetHeightPixels: 2160 },
  { presetValue: '7680x4320', presetDisplayLabel: '8K', presetWidthPixels: 7680, presetHeightPixels: 4320 },
];

export const RESOLUTION_MULTIPLIER_OPTIONS: ResolutionMultiplierOption[] = [
  { multiplierValue: 2, multiplierDisplayLabel: '2x' },
  { multiplierValue: 3, multiplierDisplayLabel: '3x' },
  { multiplierValue: 4, multiplierDisplayLabel: '4x' },
];

export const FRAMERATE_PRESET_OPTIONS: FrameratePresetOption[] = [
  { presetFramesPerSecond: 30, presetDisplayLabel: '30' },
  { presetFramesPerSecond: 48, presetDisplayLabel: '48' },
  { presetFramesPerSecond: 60, presetDisplayLabel: '60' },
  { presetFramesPerSecond: 120, presetDisplayLabel: '120' },
  { presetFramesPerSecond: 144, presetDisplayLabel: '144' },
  { presetFramesPerSecond: 240, presetDisplayLabel: '240' },
];

export const FRAMERATE_MULTIPLIER_OPTIONS: FramerateMultiplierOption[] = [
  { multiplierValue: 2, multiplierDisplayLabel: '2x' },
  { multiplierValue: 3, multiplierDisplayLabel: '3x' },
  { multiplierValue: 4, multiplierDisplayLabel: '4x' },
  { multiplierValue: 5, multiplierDisplayLabel: '5x' },
];

export const UPSCALING_MODEL_CONFIGURATIONS: UpscalingModelConfiguration[] = [
  {
    modelIdentifierValue: 'realesr-animevideov3',
    modelDisplayName: 'Anime',
    modelDescriptionTooltip: 'Rapido, suporta 2x/3x/4x. Bom para anime e uso geral',
    supportedScaleFactors: [2, 3, 4],
    estimatedRelativeSpeed: 'fast',
  },
  {
    modelIdentifierValue: 'realesrgan-plus',
    modelDisplayName: 'Live-Action',
    modelDescriptionTooltip: 'Melhor qualidade para filmes reais. So suporta 4x. ~10x mais lento',
    supportedScaleFactors: [4],
    estimatedRelativeSpeed: 'slow',
  },
  {
    modelIdentifierValue: 'realesrgan-plus-anime',
    modelDisplayName: 'Anime+',
    modelDescriptionTooltip: 'Qualidade premium para anime. So suporta 4x',
    supportedScaleFactors: [4],
    estimatedRelativeSpeed: 'slow',
  },
];

export const VIDEO_SPLIT_COUNT_OPTIONS: VideoSplitCountOption[] = [
  { splitCountValue: 1, splitCountDisplayLabel: '1 (sem dividir)', splitCountDescriptionTooltip: 'Processa inteiro' },
  { splitCountValue: 2, splitCountDisplayLabel: '2 partes', splitCountDescriptionTooltip: 'Recomendado' },
  { splitCountValue: 3, splitCountDisplayLabel: '3 partes', splitCountDescriptionTooltip: '' },
  { splitCountValue: 4, splitCountDisplayLabel: '4 partes', splitCountDescriptionTooltip: 'Requer bastante VRAM' },
];

export const ENHANCEMENT_JOB_STATUS_STYLE_MAP: Record<VideoEnhancementJobStatus, EnhancementJobStatusStyleConfiguration> = {
  ready_for_processing: { statusBackgroundColorClass: 'bg-gray-700/50', statusTextColorClass: 'text-gray-400' },
  queued_waiting_to_start: { statusBackgroundColorClass: 'bg-yellow-900/30', statusTextColorClass: 'text-yellow-400' },
  actively_processing: { statusBackgroundColorClass: 'bg-green-900/30', statusTextColorClass: 'text-green-400' },
  starting_initialization: { statusBackgroundColorClass: 'bg-blue-900/30', statusTextColorClass: 'text-blue-400' },
  completed_successfully: { statusBackgroundColorClass: 'bg-emerald-900/30', statusTextColorClass: 'text-emerald-400' },
  failed_with_error: { statusBackgroundColorClass: 'bg-red-900/30', statusTextColorClass: 'text-red-400' },
  cancelled_by_user: { statusBackgroundColorClass: 'bg-orange-900/30', statusTextColorClass: 'text-orange-400' },
  paused_by_user: { statusBackgroundColorClass: 'bg-purple-900/30', statusTextColorClass: 'text-purple-400' },
};

export const ENHANCEMENT_JOB_STATUS_DISPLAY_LABELS: Record<VideoEnhancementJobStatus, string> = {
  ready_for_processing: 'Pronto',
  queued_waiting_to_start: 'Na fila',
  starting_initialization: 'Iniciando',
  actively_processing: 'Processando',
  completed_successfully: 'Concluido',
  failed_with_error: 'Erro',
  cancelled_by_user: 'Cancelado',
  paused_by_user: 'Pausado',
};

export const DEFAULT_ENHANCEMENT_CONFIGURATION: DefaultEnhancementConfigurationState = {
  resolutionSelectionMode: 'multiplier',
  resolutionMultiplierValue: '2',
  resolutionPresetValue: '1920x1080',
  customResolutionWidthPixels: 1920,
  customResolutionHeightPixels: 1080,
  framerateSelectionMode: 'keep_original',
  framerateMultiplierValue: 2,
  frameratePresetValue: 60,
  customFramerateValue: 60,
  selectedUpscalingModelName: 'realesr-animevideov3',
  videoSplitPartCount: 1,
  outputDirectoryPath: '',
};
