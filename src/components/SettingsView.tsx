import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Music,
  Play,
  Plus,
  PlusSquare,
  Share,
  Smartphone,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ACCENT_THEMES,
  type AccentThemeId,
} from '../hooks/useTheme';
import { previewRingtone, stopMilitaryAlarm } from '../lib/alarmAudio';
import { isNativeIosApp } from '../lib/nativeAlarm';
import {
  deleteCustomRingtone,
  getCustomRingtoneName,
  getSelectedRingtoneId,
  RINGTONE_PRESETS,
  saveCustomRingtone,
  setSelectedRingtoneId,
  type RingtoneId,
} from '../lib/ringtoneStorage';
import type { Category, ThemeMode } from '../types/task';
import { PET_AVATARS, UserAvatar } from './UserAvatar';

interface SettingsViewProps {
  user: User | null;
  profileName: string;
  profileTimezone: string;
  profileAvatar: string | null;
  googleAvatarUrl: string | null;
  onUpdateProfile: (
    displayName: string,
    timezone: string,
    avatarUrl?: string | null
  ) => Promise<void>;
  isSupabaseConfigured: boolean;
  onSignOut: () => Promise<void>;
  onOpenLogin: () => void;
  pushSupported: boolean;
  iosNeedsInstall: boolean;
  pushSubscribed: boolean;
  pushBusy: boolean;
  pushTesting: boolean;
  onTogglePush: () => Promise<void>;
  onSendTestPush: () => Promise<void>;
  alarmEnabled: boolean;
  onToggleAlarm: (next: boolean) => void;
  onTestAlarm: () => void;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  accentTheme: AccentThemeId;
  onChangeAccentTheme: (accent: AccentThemeId) => void;
  showLunar: boolean;
  onToggleLunar: (next: boolean) => void;
  weeklyPlanReminder: boolean;
  onToggleWeeklyPlan: (next: boolean) => void;
  categories: Category[];
  onSaveCategory: (category: Category) => Promise<Category>;
  onDeleteCategory: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onShowInfo: (msg: string) => void;
  onReplayOnboarding: () => void;
}

const PRESET_COLORS = [
  '#2F6FED',
  '#E8772E',
  '#2E9E6A',
  '#8A8798',
  '#5B4FE0',
  '#EC4899',
  '#0E8A7E',
  '#D97706',
];

export function SettingsView({
  user,
  profileName,
  profileTimezone,
  profileAvatar,
  googleAvatarUrl,
  onUpdateProfile,
  isSupabaseConfigured,
  onSignOut,
  onOpenLogin,
  pushSupported,
  iosNeedsInstall,
  pushSubscribed,
  pushBusy,
  pushTesting,
  onTogglePush,
  onSendTestPush,
  alarmEnabled,
  onToggleAlarm,
  onTestAlarm,
  theme,
  onChangeTheme,
  accentTheme,
  onChangeAccentTheme,
  showLunar,
  onToggleLunar,
  weeklyPlanReminder,
  onToggleWeeklyPlan,
  categories,
  onSaveCategory,
  onDeleteCategory,
  onClearAll,
  onShowInfo,
  onReplayOnboarding,
}: SettingsViewProps) {
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState(profileName);
  const [editTimezone, setEditTimezone] = useState(profileTimezone);
  const [editAvatar, setEditAvatar] = useState<string | null>(profileAvatar);
  const [savingProfile, setSavingProfile] = useState(false);

  const [showCategories, setShowCategories] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[4]);
  const [confirmClear, setConfirmClear] = useState(false);

  // State nhạc chuông mẫu & upload từ máy
  const [selectedRingtone, setSelectedRingtone] = useState<RingtoneId>(
    getSelectedRingtoneId
  );
  const [customRingtoneName, setCustomRingtoneName] = useState<string | null>(
    getCustomRingtoneName
  );
  const [previewingId, setPreviewingId] = useState<RingtoneId | null>(null);
  const [uploadingRingtone, setUploadingRingtone] = useState(false);
  const ringtoneInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectRingtone = (id: RingtoneId) => {
    setSelectedRingtone(id);
    setSelectedRingtoneId(id);
    previewRingtone(id, 3500);
    setPreviewingId(id);
    window.setTimeout(() => {
      setPreviewingId((cur) => (cur === id ? null : cur));
    }, 3500);
  };

  const handleTogglePreview = (id: RingtoneId) => {
    if (previewingId === id) {
      stopMilitaryAlarm();
      setPreviewingId(null);
      return;
    }
    previewRingtone(id, 4000);
    setPreviewingId(id);
    window.setTimeout(() => {
      setPreviewingId((cur) => (cur === id ? null : cur));
    }, 4000);
  };

  const handleUploadRingtone = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingRingtone(true);
    try {
      const savedName = await saveCustomRingtone(file);
      setCustomRingtoneName(savedName);
      setSelectedRingtone('custom');
      onShowInfo(`Đã chọn nhạc chuông "${savedName}" 🎵`);
      previewRingtone('custom', 4000);
      setPreviewingId('custom');
      window.setTimeout(() => {
        setPreviewingId((cur) => (cur === 'custom' ? null : cur));
      }, 4000);
    } catch (err) {
      onShowInfo(
        err instanceof Error ? err.message : 'Không tải được file nhạc chuông.'
      );
    } finally {
      setUploadingRingtone(false);
    }
  };

  const handleRemoveCustomRingtone = async () => {
    stopMilitaryAlarm();
    setPreviewingId(null);
    await deleteCustomRingtone();
    setCustomRingtoneName(null);
    setSelectedRingtone('military');
    onShowInfo('Đã xoá nhạc chuông tự tải, chuyển về Kèn quân đội.');
  };

  const displayName = user ? profileName : 'Chế độ cục bộ';
  const emailText = user?.email
    ? user.email
    : isSupabaseConfigured
      ? 'Bấm để đăng nhập & đồng bộ đám mây'
      : 'Chưa cấu hình .env.local (đang lưu trên máy)';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!editDisplayName.trim()) return;
    setSavingProfile(true);
    try {
      await onUpdateProfile(editDisplayName.trim(), editTimezone, editAvatar);
      setShowProfileEdit(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const isNative = isNativeIosApp();

  const notiStatusText = isNative
    ? pushSubscribed
      ? 'Đã bật thông báo iOS + chuông quân đội'
      : 'Chưa cấp quyền – gạt bật để nhận nhắc khi khoá màn hình'
    : iosNeedsInstall
      ? 'Cài lên Màn hình chính để bật trên iPhone'
      : !pushSupported
        ? 'Trình duyệt này chưa hỗ trợ Web Push'
        : pushSubscribed
          ? 'Đã bật trên thiết bị này'
          : 'Đang tắt – bạn sẽ không nhận lời nhắc';

  const notiStatusColor = pushSubscribed
    ? 'text-[#1E7A4F] dark:text-[#4ADE80]'
    : 'text-[#B42318] dark:text-[#FCA5A5]';

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onSaveCategory({
      id: '',
      name: newName.trim(),
      color: newColor,
    });
    setNewName('');
  };

  const themeOptions: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: 'Sáng' },
    { value: 'dark', label: 'Tối' },
    { value: 'system', label: 'Theo máy' },
  ];

  return (
    <div className="flex flex-col gap-3.5 pt-5 pb-6">
      <h1 className="m-0 text-[28px] font-bold tracking-[-0.5px] text-[#1C1B29] dark:text-[#F2F1F8]">
        Cài đặt
      </h1>

      {/* Thẻ tài khoản — bấm vào để chỉnh sửa trang cá nhân */}
      <div className="overflow-hidden rounded-[20px] bg-white dark:bg-[#1E1D29]">
        <button
          type="button"
          onClick={() => {
            if (user) {
              setEditDisplayName(profileName);
              setEditTimezone(profileTimezone);
              setEditAvatar(profileAvatar);
              setShowProfileEdit((v) => !v);
            } else if (isSupabaseConfigured) {
              onOpenLogin();
            } else {
              onShowInfo(
                'Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY vào .env.local để đăng nhập.'
              );
            }
          }}
          className="flex w-full items-center gap-3 border-0 bg-transparent p-3.5 text-left"
        >
          <UserAvatar
            name={user ? displayName : 'NN'}
            avatarUrl={user ? profileAvatar : null}
            sizeClass="h-12 w-12"
            textClass="text-[17px]"
            emojiClass="text-[26px]"
          />
          <span className="flex flex-1 flex-col gap-[2px] min-w-0">
            <span className="text-[16px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] truncate">
              {displayName}
            </span>
            <span className="text-[13px] text-[#6B6880] dark:text-[#A3A0B8] truncate">
              {emailText}
            </span>
          </span>
          {showProfileEdit ? (
            <ChevronDown className="h-[18px] w-[18px] text-[#8A8798] flex-none" />
          ) : (
            <ChevronRight className="h-[18px] w-[18px] text-[#8A8798] flex-none" />
          )}
        </button>

        {user && showProfileEdit && (
          <form
            onSubmit={handleSaveProfile}
            className="flex flex-col gap-3 border-t border-[#F1F0F6] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622] p-4"
          >
            {/* Bộ chọn ảnh đại diện: Ảnh Gmail hoặc 8 thú cưng có sẵn */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]">
                  Ảnh đại diện (hiện trên Bảng xếp hạng)
                </span>
                {googleAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setEditAvatar(googleAvatarUrl)}
                    className={`rounded-full border-0 px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      editAvatar === googleAvatarUrl
                        ? 'bg-[#5B4FE0] text-white dark:bg-[#6A5CF5]'
                        : 'bg-[#EFEDFD] text-[#5B4FE0] dark:bg-[#2B2650] dark:text-[#C4BDFF]'
                    }`}
                  >
                    Dùng ảnh Gmail
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PET_AVATARS.map((pet) => {
                  const active = editAvatar === pet.id;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setEditAvatar(pet.id)}
                      className={`flex flex-col items-center gap-1 rounded-[14px] border p-2 transition-all ${
                        active
                          ? 'border-[#5B4FE0] bg-[#EFEDFD] dark:border-[#6A5CF5] dark:bg-[#2B2650]'
                          : 'border-[#E4E2EE] dark:border-[#2A2838] bg-white dark:bg-[#1E1D29]'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: pet.bg }}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[22px]"
                      >
                        {pet.emoji}
                      </span>
                      <span className="text-[11px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
                        {pet.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="profile-name"
                className="text-[12px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
              >
                Tên hiển thị (hiện trong nhóm chung)
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
                placeholder="Nhập tên của bạn..."
                className="h-[44px] rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-3 text-[14px] font-medium text-[#1C1B29] dark:text-[#F2F1F8] outline-none focus:border-[#5B4FE0]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="profile-tz"
                className="text-[12px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]"
              >
                Múi giờ nhắc nhở
              </label>
              <select
                id="profile-tz"
                value={editTimezone}
                onChange={(e) => setEditTimezone(e.target.value)}
                className="h-[44px] rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
              >
                <option value="Asia/Ho_Chi_Minh">Việt Nam (Asia/Ho_Chi_Minh, UTC+7)</option>
                <option value="Asia/Tokyo">Nhật Bản (Asia/Tokyo, UTC+9)</option>
                <option value="Asia/Seoul">Hàn Quốc (Asia/Seoul, UTC+9)</option>
                <option value="Asia/Singapore">Singapore (UTC+8)</option>
                <option value="Europe/London">London (UTC+0)</option>
                <option value="America/Los_Angeles">Mỹ – Pacific (UTC-8)</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowProfileEdit(false)}
                className="h-[42px] flex-1 rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[13px] font-semibold text-[#6B6880] dark:text-[#A3A0B8]"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={savingProfile || !editDisplayName.trim()}
                className="h-[42px] flex-1 rounded-[12px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[13px] font-bold text-white disabled:opacity-50"
              >
                {savingProfile ? 'Đang lưu...' : 'Lưu hồ sơ'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Thẻ Thông báo nhắc việc (Web Push thật) */}
      <section className="flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[12px] bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
            <Bell className="h-5 w-5" strokeWidth={2} />
          </span>
          <span className="flex flex-1 flex-col gap-[2px]">
            <span className="text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
              Thông báo nhắc việc
            </span>
            <span className={`text-[12px] ${notiStatusColor}`}>
              {notiStatusText}
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={pushSubscribed}
            aria-label="Bật thông báo nhắc việc"
            disabled={pushBusy || !pushSupported || iosNeedsInstall}
            onClick={() => void onTogglePush()}
            className={`flex h-8 w-[52px] flex-none items-center rounded-full border-0 p-[3px] transition-colors disabled:opacity-45 ${
              pushSubscribed
                ? 'justify-end bg-[#5B4FE0] dark:bg-[#6A5CF5]'
                : 'justify-start bg-[#D6D4E2] dark:bg-[#3A384D]'
            }`}
          >
            <span className="h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)]" />
          </button>
        </div>

        <button
          type="button"
          disabled={pushTesting || (!isNative && !pushSubscribed)}
          onClick={() => void onSendTestPush()}
          className="h-[44px] rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] text-[14px] font-semibold text-[#4335C9] dark:text-[#C4BDFF] disabled:opacity-50"
        >
          {pushTesting
            ? 'Đang gửi thông báo thử...'
            : isNative
              ? 'Thử thông báo khoá màn hình (sau 5s)'
              : 'Gửi thông báo thử'}
        </button>
      </section>

      {/* Thẻ Chuông báo thức + Chọn nhạc chuông mẫu / Tải từ máy */}
      <section className="flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[12px] bg-[#FFF1E6] dark:bg-[#3A2617] text-[20px]">
            🎺
          </span>
          <span className="flex flex-1 flex-col gap-[2px]">
            <span className="text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
              Báo thức &amp; Nhạc chuông
            </span>
            <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
              Reo chuông liên tục tới khi tự bấm tắt
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={alarmEnabled}
            aria-label="Bật chuông báo thức"
            onClick={() => onToggleAlarm(!alarmEnabled)}
            className={`flex h-8 w-[52px] flex-none items-center rounded-full border-0 p-[3px] transition-colors ${
              alarmEnabled
                ? 'justify-end bg-[#E8772E]'
                : 'justify-start bg-[#D6D4E2] dark:bg-[#3A384D]'
            }`}
          >
            <span className="h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)]" />
          </button>
        </div>

        {/* Danh sách nhạc chuông mẫu */}
        <div className="flex flex-col gap-1.5">
          {RINGTONE_PRESETS.map((preset) => {
            const active = selectedRingtone === preset.id;
            const playing = previewingId === preset.id;
            return (
              <div
                key={preset.id}
                className={`flex items-center gap-2.5 rounded-[14px] border px-3 py-2.5 transition-colors ${
                  active
                    ? 'border-[#5B4FE0] bg-[#EFEDFD] dark:border-[#6A5CF5] dark:bg-[#2B2650]'
                    : 'border-[#ECEAF3] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectRingtone(preset.id)}
                  className="flex flex-1 items-center gap-2.5 border-0 bg-transparent p-0 text-left"
                >
                  <span className="text-[18px] leading-none">{preset.emoji}</span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-[13.5px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
                      {preset.name}
                    </span>
                    <span className="text-[11.5px] text-[#6B6880] dark:text-[#A3A0B8]">
                      {preset.subtitle}
                    </span>
                  </span>
                  {active && (
                    <Check className="h-4 w-4 flex-none text-[#5B4FE0] dark:text-[#C4BDFF]" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Nghe thử ${preset.name}`}
                  onClick={() => handleTogglePreview(preset.id)}
                  className="flex h-8 w-8 flex-none items-center justify-center rounded-full border-0 bg-white dark:bg-[#262436] text-[#5B4FE0] dark:text-[#C4BDFF] shadow-xs"
                >
                  {playing ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                </button>
              </div>
            );
          })}

          {/* Nhạc chuông tự tải từ máy */}
          {customRingtoneName && (
            <div
              className={`flex items-center gap-2.5 rounded-[14px] border px-3 py-2.5 transition-colors ${
                selectedRingtone === 'custom'
                  ? 'border-[#5B4FE0] bg-[#EFEDFD] dark:border-[#6A5CF5] dark:bg-[#2B2650]'
                  : 'border-[#ECEAF3] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectRingtone('custom')}
                className="flex min-w-0 flex-1 items-center gap-2.5 border-0 bg-transparent p-0 text-left"
              >
                <Music className="h-4 w-4 flex-none text-[#5B4FE0] dark:text-[#C4BDFF]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13.5px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
                    {customRingtoneName}
                  </span>
                  <span className="text-[11.5px] text-[#6B6880] dark:text-[#A3A0B8]">
                    Nhạc chuông tải lên từ máy
                  </span>
                </span>
                {selectedRingtone === 'custom' && (
                  <Check className="h-4 w-4 flex-none text-[#5B4FE0] dark:text-[#C4BDFF]" />
                )}
              </button>
              <button
                type="button"
                aria-label="Nghe thử nhạc tự tải"
                onClick={() => handleTogglePreview('custom')}
                className="flex h-8 w-8 flex-none items-center justify-center rounded-full border-0 bg-white dark:bg-[#262436] text-[#5B4FE0] dark:text-[#C4BDFF]"
              >
                {previewingId === 'custom' ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
              </button>
              <button
                type="button"
                aria-label="Xoá nhạc chuông tự tải"
                onClick={() => void handleRemoveCustomRingtone()}
                className="flex h-8 w-8 flex-none items-center justify-center rounded-full border-0 bg-transparent text-[#8A8798] hover:text-[#D9383A]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Nút tải nhạc chuông từ máy + Nút mở thử màn hình báo thức */}
        <input
          ref={ringtoneInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a,.ogg"
          onChange={(e) => void handleUploadRingtone(e)}
          className="hidden"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={uploadingRingtone}
            onClick={() => ringtoneInputRef.current?.click()}
            className="flex h-[44px] items-center justify-center gap-1.5 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-2 text-[13px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF]" />
            <span>{uploadingRingtone ? 'Đang lưu...' : 'Tải nhạc từ máy'}</span>
          </button>

          <button
            type="button"
            onClick={onTestAlarm}
            className="h-[44px] rounded-[14px] border border-[#F6DDC2] dark:border-[#4D341F] bg-[#FFF6EC] dark:bg-[#2C1F14] px-2 text-[13px] font-semibold text-[#B4500F] dark:text-[#FFB07A]"
          >
            Thử màn báo thức 🔔
          </button>
        </div>

        <p className="m-0 text-[11.5px] leading-relaxed text-[#8A8798]">
          Hỗ trợ .mp3, .wav, .m4a (tối đa 10 MB, lưu an toàn trên máy). Khi mở
          app / bấm vào thông báo sẽ phát đúng nhạc bạn chọn.
        </p>
      </section>

      {/* Hướng dẫn iPhone 3 bước — CHỈ hiện trên trình duyệt Web, ẩn khi đã cài app .ipa */}
      {!isNative && (
        <section
          className={`flex flex-col gap-2.5 rounded-[20px] border p-4 ${
            iosNeedsInstall
              ? 'border-[#E8772E] bg-[#FFF1E6] dark:bg-[#3A2617] dark:border-[#FFB07A]/50'
              : 'border-[#F6DDC2] dark:border-[#4D341F] bg-[#FFF6EC] dark:bg-[#2C1F14]'
          }`}
        >
          <span className="text-[14px] font-bold text-[#7A3A0A] dark:text-[#FFB07A]">
            {iosNeedsInstall
              ? 'Bạn đang mở bằng Safari trên iPhone — làm 3 bước để bật thông báo:'
              : 'Dùng iPhone? Làm 3 bước để nhận thông báo'}
          </span>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            <li className="flex items-center gap-2.5 text-[13px] text-[#4A3520] dark:text-[#E8D0BD]">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white dark:bg-[#3A2617] font-bold text-[#B4500F] dark:text-[#FFB07A]">
                1
              </span>
              <span className="flex-1">Mở bằng Safari, bấm nút Chia sẻ</span>
              <Share className="h-4 w-4 flex-none text-[#B4500F] dark:text-[#FFB07A]" />
            </li>
            <li className="flex items-center gap-2.5 text-[13px] text-[#4A3520] dark:text-[#E8D0BD]">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white dark:bg-[#3A2617] font-bold text-[#B4500F] dark:text-[#FFB07A]">
                2
              </span>
              <span className="flex-1">Chọn &ldquo;Thêm vào Màn hình chính&rdquo;</span>
              <PlusSquare className="h-4 w-4 flex-none text-[#B4500F] dark:text-[#FFB07A]" />
            </li>
            <li className="flex items-center gap-2.5 text-[13px] text-[#4A3520] dark:text-[#E8D0BD]">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white dark:bg-[#3A2617] font-bold text-[#B4500F] dark:text-[#FFB07A]">
                3
              </span>
              <span className="flex-1">Mở app từ màn hình chính, bật thông báo</span>
              <Smartphone className="h-4 w-4 flex-none text-[#B4500F] dark:text-[#FFB07A]" />
            </li>
          </ol>
        </section>
      )}

      {/* Giao diện Sáng / Tối / Theo máy + Bộ 6 Theme màu sắc */}
      <section className="flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4">
        <span className="text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
          Giao diện &amp; Chủ đề màu
        </span>
        <div
          role="radiogroup"
          aria-label="Giao diện"
          className="grid grid-cols-3 gap-1 rounded-[14px] bg-[#F1F0F6] dark:bg-[#121119] p-1"
        >
          {themeOptions.map((opt) => {
            const on = theme === opt.value;
            return (
              <button
                key={opt.value}
                role="radio"
                aria-checked={on}
                type="button"
                onClick={() => onChangeTheme(opt.value)}
                className={`h-10 rounded-[10px] border-0 text-[13px] transition-all ${
                  on
                    ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                    : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Bộ 6 Theme màu sắc dạng vòng tròn tinh gọn, sang trọng */}
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
              Màu chủ đạo
            </span>
            <span className="text-[12.5px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
              {ACCENT_THEMES.find((t) => t.id === accentTheme)?.name ??
                'Tím Lavender'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#F6F5FB] dark:bg-[#121119] px-3 py-2.5">
            {ACCENT_THEMES.map((t) => {
              const active = accentTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-label={t.name}
                  title={t.name}
                  onClick={() => onChangeAccentTheme(t.id)}
                  style={{
                    backgroundColor: t.swatch,
                    boxShadow: active
                      ? `0 0 0 2.5px #FFFFFF, 0 0 0 4.5px ${t.swatch}`
                      : undefined,
                  }}
                  className={`flex h-9 w-9 flex-none items-center justify-center rounded-full border-0 text-white transition-transform active:scale-95 ${
                    active ? 'scale-105' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  {active && <Check className="h-4 w-4" strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Nhóm & màu sắc + Xoá dữ liệu / Đăng xuất */}
      <section className="flex flex-col overflow-hidden rounded-[20px] bg-white dark:bg-[#1E1D29]">
        <button
          type="button"
          onClick={() => setShowCategories((v) => !v)}
          className="flex min-h-[56px] w-full items-center gap-3 border-0 border-b border-[#F1F0F6] dark:border-[#2A2838] bg-transparent px-4 text-left text-[#1C1B29] dark:text-[#F2F1F8]"
        >
          <span className="flex gap-[3px]">
            {categories.slice(0, 3).map((cat) => (
              <span
                key={cat.id}
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
            ))}
          </span>
          <span className="flex-1 text-[15px] font-medium">Nhóm &amp; màu sắc</span>
          {showCategories ? (
            <ChevronDown className="h-[18px] w-[18px] text-[#8A8798]" />
          ) : (
            <ChevronRight className="h-[18px] w-[18px] text-[#8A8798]" />
          )}
        </button>

        {showCategories && (
          <div className="flex flex-col gap-3 border-b border-[#F1F0F6] dark:border-[#2A2838] bg-[#F9F8FC] dark:bg-[#171622] p-4">
            <div className="flex flex-col gap-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between rounded-[14px] bg-white dark:bg-[#1E1D29] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-[14px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]">
                      {cat.name}
                    </span>
                  </div>
                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void onDeleteCategory(cat.id)}
                      aria-label={`Xoá nhóm ${cat.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border-0 bg-transparent text-[#8A8798] hover:text-[#B42318]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Tên nhóm mới (vd: Thể thao)"
                  className="h-[44px] flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />
                <button
                  type="submit"
                  disabled={!newName.trim()}
                  aria-label="Thêm nhóm"
                  className="flex h-[44px] w-[44px] flex-none items-center justify-center rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white disabled:opacity-40"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setNewColor(hex)}
                    aria-label={`Chọn màu ${hex}`}
                    className={`h-7 w-7 rounded-full border-0 transition-transform ${
                      newColor === hex
                        ? 'scale-110 ring-2 ring-offset-2 ring-[#5B4FE0] dark:ring-offset-[#171622]'
                        : 'opacity-80'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </form>
          </div>
        )}

        {/* Công tắc Hiện lịch âm & Nhắc lên kế hoạch tuần (giống CaiDat.dc.html 100%) */}
        <div className="flex min-h-[60px] items-center gap-3 border-b border-[#F1F0F6] dark:border-[#2A2838] px-4 py-2">
          <span className="flex flex-1 flex-col gap-[2px]">
            <span className="text-[15px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]">
              Hiện lịch âm
            </span>
            <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
              Ngày âm dưới ngày dương, hỗ trợ lặp rằm &amp; mùng 1
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showLunar}
            aria-label="Hiện lịch âm"
            onClick={() => onToggleLunar(!showLunar)}
            className={`flex h-8 w-[52px] flex-none items-center rounded-full border-0 p-[3px] transition-colors ${
              showLunar
                ? 'justify-end bg-[#5B4FE0] dark:bg-[#6A5CF5]'
                : 'justify-start bg-[#D6D4E2] dark:bg-[#3A384D]'
            }`}
          >
            <span className="h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)]" />
          </button>
        </div>

        <div className="flex min-h-[60px] items-center gap-3 border-b border-[#F1F0F6] dark:border-[#2A2838] px-4 py-2">
          <span className="flex flex-1 flex-col gap-[2px]">
            <span className="text-[15px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]">
              Nhắc lên kế hoạch tuần
            </span>
            <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
              Chủ nhật, 20:00
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={weeklyPlanReminder}
            aria-label="Nhắc lên kế hoạch tuần"
            onClick={() => onToggleWeeklyPlan(!weeklyPlanReminder)}
            className={`flex h-8 w-[52px] flex-none items-center rounded-full border-0 p-[3px] transition-colors ${
              weeklyPlanReminder
                ? 'justify-end bg-[#5B4FE0] dark:bg-[#6A5CF5]'
                : 'justify-start bg-[#D6D4E2] dark:bg-[#3A384D]'
            }`}
          >
            <span className="h-[26px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)]" />
          </button>
        </div>

        {/* Xem lại màn hình chào mừng */}
        <button
          type="button"
          onClick={onReplayOnboarding}
          className="flex min-h-[56px] w-full items-center justify-between border-0 border-b border-[#F1F0F6] dark:border-[#2A2838] bg-transparent px-4 text-left text-[15px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]"
        >
          <span>Xem lại giới thiệu ứng dụng</span>
          <ChevronRight className="h-[18px] w-[18px] text-[#8A8798]" />
        </button>

        {/* Xoá toàn bộ công việc */}
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className={`min-h-[56px] border-0 bg-transparent px-4 text-left text-[15px] font-medium text-[#6B6880] dark:text-[#A3A0B8] ${
              user ? 'border-b border-[#F1F0F6] dark:border-[#2A2838]' : ''
            }`}
          >
            Xoá toàn bộ công việc
          </button>
        ) : (
          <div className="flex items-center gap-2 border-b border-[#F1F0F6] dark:border-[#2A2838] p-3">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="h-[44px] flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-transparent text-[14px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]"
            >
              Huỷ
            </button>
            <button
              type="button"
              onClick={async () => {
                await onClearAll();
                setConfirmClear(false);
              }}
              className="h-[44px] flex-1 rounded-[14px] border-0 bg-[#B42318] text-[14px] font-semibold text-white"
            >
              Chắc chắn xoá
            </button>
          </div>
        )}

        {/* Đăng xuất */}
        {user && (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="min-h-[56px] border-0 bg-transparent px-4 text-left text-[15px] font-semibold text-[#B42318] dark:text-[#FCA5A5]"
          >
            Đăng xuất
          </button>
        )}
      </section>

      {/* Thông tin bản quyền & tác giả */}
      <footer className="mt-1 flex flex-col items-center gap-2 rounded-[20px] bg-white/80 dark:bg-[#1E1D29]/80 px-4 py-4 text-center">
        <p className="m-0 text-[13px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
          © {new Date().getFullYear()} Nhắc Nè · Bản quyền thuộc về{' '}
          <span className="text-[#5B4FE0] dark:text-[#C4BDFF]">GiangHọcCode</span>
        </p>
        <a
          href="https://www.facebook.com/share/1CpvC24nwq/?mibextid=wwXIfr"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-[38px] items-center gap-2 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-4 text-[13px] font-semibold text-[#4335C9] dark:text-[#C4BDFF] no-underline"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
          </svg>
          <span>Facebook: GiangHọcCode</span>
        </a>
      </footer>
    </div>
  );
}
