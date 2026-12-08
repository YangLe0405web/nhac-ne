import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import {
  Backpack,
  Bell,
  Calendar,
  Check,
  ClipboardList,
  Clock,
  Compass,
  Link2,
  MapPin,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  SharedItemSection,
  SharedList,
  SharedListItem,
  SharedListMember,
  SharedListType,
} from '../hooks/useSharedLists';
import {
  formatShortDateButton,
  fromDateString,
  getTodayDateString,
} from '../lib/dateUtils';
import {
  getHotspotsForLocation,
  VIETNAM_HOTSPOTS,
} from '../lib/vietnamHotspots';

interface SharedListsViewProps {
  isLoggedIn: boolean;
  userId: string | null;
  lists: SharedList[];
  selectedListId: string | null;
  items: SharedListItem[];
  members: SharedListMember[];
  memberCount: number;
  onSelectList: (id: string) => void;
  onCreateList: (
    name: string,
    eventDate: string | null,
    listType: SharedListType,
    location: string
  ) => Promise<void>;
  onUpdateListSettings: (
    listId: string,
    patch: {
      name: string;
      listType: SharedListType;
      location: string;
      eventDate: string | null;
      eventTime: string | null;
      remindOffsetMin: number | null;
      eventNote: string;
    }
  ) => Promise<void>;
  onJoinByCode: (code: string) => Promise<boolean>;
  onAddItem: (
    title: string,
    section: SharedItemSection,
    dueDate: string | null
  ) => Promise<void>;
  onToggleItem: (item: SharedListItem) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onDeleteOrLeaveList: (list: SharedList) => Promise<void>;
  onCopyInvite: (link: string) => void;
  onOpenLogin: () => void;
}

const GROUP_REMIND_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Không nhắc' },
  { value: 0, label: 'Đúng giờ' },
  { value: 30, label: '30 phút' },
  { value: 60, label: '1 tiếng' },
  { value: 1440, label: 'Trước 1 ngày' },
];

const PACKING_SUGGESTIONS = [
  'CCCD / Giấy tờ',
  'Sạc dự phòng',
  'Áo khoác ấm',
  'Thuốc cá nhân',
  'Nước uống',
  'Kem chống nắng',
];

function formatCountdown(eventDate: string): string {
  const today = fromDateString(getTodayDateString());
  const target = fromDateString(eventDate);
  const diff = differenceInCalendarDays(target, today);
  if (diff === 0) return 'Diễn ra hôm nay 🎉';
  if (diff > 0) return `Còn ${diff} ngày nữa`;
  return `Đã qua ${Math.abs(diff)} ngày`;
}

export function SharedListsView({
  isLoggedIn,
  userId,
  lists,
  selectedListId,
  items,
  members,
  memberCount,
  onSelectList,
  onCreateList,
  onUpdateListSettings,
  onJoinByCode,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onDeleteOrLeaveList,
  onCopyInvite,
  onOpenLogin,
}: SharedListsViewProps) {
  const [newListName, setNewListName] = useState('');
  const [newListType, setNewListType] = useState<SharedListType>('trip');
  const [newListLocation, setNewListLocation] = useState('');
  const [newListDate, setNewListDate] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showCreateBox, setShowCreateBox] = useState(false);
  const [showJoinBox, setShowJoinBox] = useState(false);

  const [activeSection, setActiveSection] = useState<SharedItemSection>('task');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDueDate, setNewItemDueDate] = useState('');

  // Form cài đặt nhóm & xem danh sách thành viên
  const [showSettings, setShowSettings] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<SharedListType>('general');
  const [editLocation, setEditLocation] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editRemind, setEditRemind] = useState<number | null>(null);
  const [editNote, setEditNote] = useState('');

  const selectedList = lists.find((l) => l.id === selectedListId) ?? null;

  useEffect(() => {
    if (selectedList) {
      setEditName(selectedList.name);
      setEditType(selectedList.listType);
      setEditLocation(selectedList.location);
      setEditDate(selectedList.eventDate ?? '');
      setEditTime(selectedList.eventTime ?? '');
      setEditRemind(selectedList.remindOffsetMin);
      setEditNote(selectedList.eventNote ?? '');
      // Nếu là nhóm Đi chơi thì mở mặc định tab Địa điểm, ngược lại mở Công việc
      setActiveSection(selectedList.listType === 'trip' ? 'place' : 'task');
    }
    setShowSettings(false);
    setShowMembers(false);
  }, [selectedList]);

  const matchedHotspots = useMemo(() => {
    if (!selectedList || selectedList.listType !== 'trip') return null;
    return getHotspotsForLocation(selectedList.location || selectedList.name);
  }, [selectedList]);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col pt-5">
        <h1 className="m-0 text-[28px] font-bold tracking-[-0.5px] text-[#1C1B29] dark:text-[#F2F1F8]">
          Danh sách chung
        </h1>
        <div className="mt-5 rounded-[22px] bg-white dark:bg-[#1E1D29] p-6 text-center shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFEDFD] dark:bg-[#2B2650] text-[#5B4FE0] dark:text-[#C4BDFF]">
            <Users className="h-6 w-6" />
          </div>
          <p className="m-0 text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8]">
            Đăng nhập để dùng Danh sách chung
          </p>
          <p className="mt-1.5 mb-0 text-[13px] text-[#6B6880] dark:text-[#A3A0B8]">
            Tạo nhóm Đi chơi, chọn vị trí nhận gợi ý địa điểm hot, lập list chuẩn bị đồ và mời bạn bè cùng tick.
          </p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="mt-4 h-[46px] rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] px-5 text-[14px] font-bold text-white"
          >
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    await onCreateList(
      newListName,
      newListDate || null,
      newListType,
      newListType === 'trip' ? newListLocation : ''
    );
    setNewListName('');
    setNewListLocation('');
    setNewListDate('');
    setShowCreateBox(false);
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const raw = joinCode.trim();
    const match = raw.match(/[?&]join=([^&#]+)/i);
    const extracted = match ? decodeURIComponent(match[1]) : raw;
    const ok = await onJoinByCode(extracted);
    if (ok) {
      setJoinCode('');
      setShowJoinBox(false);
      setShowCreateBox(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedList || !editName.trim()) return;
    await onUpdateListSettings(selectedList.id, {
      name: editName,
      listType: editType,
      location: editType === 'trip' ? editLocation : '',
      eventDate: editDate || null,
      eventTime: editDate && editTime ? editTime : null,
      remindOffsetMin: editDate && editTime ? editRemind : null,
      eventNote: editNote,
    });
    setShowSettings(false);
  };

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    await onAddItem(
      newItemTitle,
      activeSection,
      activeSection === 'task' && newItemDueDate ? newItemDueDate : null
    );
    setNewItemTitle('');
    setNewItemDueDate('');
  };

  const placeItems = items.filter((i) => i.section === 'place');
  const taskItems = items.filter((i) => i.section === 'task');
  const packingItems = items.filter((i) => i.section === 'packing');
  const visibleItems =
    activeSection === 'place'
      ? placeItems
      : activeSection === 'packing'
        ? packingItems
        : taskItems;

  return (
    <div className="flex flex-col pt-5 pb-6">
      <header className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[14px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
            Cùng bạn bè
          </span>
          <h1 className="m-0 text-[28px] font-bold tracking-[-0.5px] leading-tight text-[#1C1B29] dark:text-[#F2F1F8]">
            Danh sách chung
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowJoinBox((v) => !v);
              setShowCreateBox(false);
            }}
            className={`flex h-[44px] items-center gap-1.5 rounded-[14px] px-3 text-[13px] font-semibold ${
              showJoinBox
                ? 'border-0 bg-[#1C1B29] text-white dark:bg-[#F2F1F8] dark:text-[#121119]'
                : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#5B4FE0] dark:text-[#C4BDFF]'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Nhập mã
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCreateBox((v) => !v);
              setShowJoinBox(false);
            }}
            aria-label="Tạo nhóm mới"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white"
          >
            <Plus className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>
      </header>

      {/* Khung nhập mã mời riêng biệt, bấm nút "Nhập mã" là mở ngay */}
      {showJoinBox && (
        <form
          onSubmit={handleJoin}
          className="mt-4 flex flex-col gap-2.5 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]"
        >
          <span className="text-[13px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
            Tham gia nhóm bằng mã mời hoặc link
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              autoFocus
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Nhập mã 10 ký tự hoặc dán link mời..."
              className="h-[44px] min-w-0 flex-1 rounded-[14px] border border-[#5B4FE0] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
            />
            <button
              type="submit"
              disabled={!joinCode.trim()}
              className="h-[44px] rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] px-4 text-[13px] font-bold text-white disabled:opacity-45"
            >
              Vào nhóm
            </button>
          </div>
        </form>
      )}

      {/* Form tạo mới (có chọn loại Đi chơi / Nhóm chung + Vị trí + Ngày) */}
      {(showCreateBox || lists.length === 0) && (
        <section className="mt-4 flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
          <form onSubmit={handleCreate} className="flex flex-col gap-2.5">
            {/* Chọn loại nhóm */}
            <div className="grid grid-cols-2 gap-1.5 rounded-[12px] bg-[#F1F0F6] dark:bg-[#121119] p-1">
              <button
                type="button"
                onClick={() => setNewListType('trip')}
                className={`flex h-[36px] items-center justify-center gap-1.5 rounded-[9px] border-0 text-[13px] ${
                  newListType === 'trip'
                    ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-xs'
                    : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                }`}
              >
                <Compass className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF]" />
                Đi chơi
              </button>
              <button
                type="button"
                onClick={() => setNewListType('general')}
                className={`flex h-[36px] items-center justify-center gap-1.5 rounded-[9px] border-0 text-[13px] ${
                  newListType === 'general'
                    ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-xs'
                    : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                }`}
              >
                <Users className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF]" />
                Nhóm chung
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder={
                  newListType === 'trip'
                    ? 'Tên chuyến đi (vd: Đi Đà Lạt)'
                    : 'Tên nhóm (vd: Đồ án nhóm)'
                }
                className="h-[44px] min-w-0 flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
              />
              <button
                type="submit"
                disabled={!newListName.trim()}
                className="h-[44px] rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] px-4 text-[13px] font-bold text-white disabled:opacity-45"
              >
                Tạo
              </button>
            </div>

            {/* Ô chọn / nhập vị trí khi chọn Đi chơi */}
            {newListType === 'trip' && (
              <div className="flex flex-col gap-2">
                <div className="flex h-[42px] items-center gap-2 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3">
                  <MapPin className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
                  <input
                    type="text"
                    value={newListLocation}
                    onChange={(e) => setNewListLocation(e.target.value)}
                    placeholder="Vị trí (vd: Đà Lạt, Vũng Tàu, Phú Quốc...)"
                    className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] outline-none"
                  />
                </div>
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                  {VIETNAM_HOTSPOTS.slice(0, 7).map((dest) => (
                    <button
                      key={dest.name}
                      type="button"
                      onClick={() => {
                        setNewListLocation(dest.name);
                        if (!newListName.trim()) {
                          setNewListName(`Đi ${dest.name}`);
                        }
                      }}
                      className={`h-[30px] flex-none rounded-full px-2.5 text-[12px] font-medium ${
                        newListLocation === dest.name
                          ? 'border-0 bg-[#5B4FE0] text-white'
                          : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#4A475C] dark:text-[#C4C1D6]'
                      }`}
                    >
                      {dest.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 h-[42px]">
              <Calendar className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
              <span className="text-[12px] text-[#6B6880] dark:text-[#A3A0B8] flex-none">
                Ngày sự kiện:
              </span>
              <input
                type="date"
                value={newListDate}
                onChange={(e) => setNewListDate(e.target.value)}
                className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-medium text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
              />
            </div>
          </form>

          <form
            onSubmit={handleJoin}
            className="flex gap-2 border-t border-[#F1F0F6] dark:border-[#2A2838] pt-3"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Hoặc dán mã mời / link mời..."
              className="h-[44px] min-w-0 flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
            />
            <button
              type="submit"
              disabled={!joinCode.trim()}
              className="flex h-[44px] items-center gap-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] px-3 text-[13px] font-semibold text-[#5B4FE0] dark:text-[#C4BDFF] disabled:opacity-45"
            >
              <UserPlus className="h-4 w-4" />
              Vào
            </button>
          </form>
        </section>
      )}

      {/* Dải chọn nhóm */}
      {lists.length > 0 && (
        <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
          {lists.map((list) => {
            const active = list.id === selectedListId;
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => onSelectList(list.id)}
                className={`h-[38px] flex-none inline-flex items-center gap-1.5 rounded-full px-4 text-[13px] transition-colors ${
                  active
                    ? 'border-0 bg-[#1C1B29] text-white dark:bg-[#F2F1F8] dark:text-[#121119] font-semibold'
                    : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8] font-medium'
                }`}
              >
                {list.listType === 'trip' && (
                  <Compass className="h-3.5 w-3.5 opacity-80" />
                )}
                {list.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Nội dung nhóm đang chọn */}
      {selectedList && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Thẻ thông tin nhóm */}
          <div className="flex flex-col gap-2.5 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="m-0 text-[18px] font-bold text-[#1C1B29] dark:text-[#F2F1F8] truncate">
                  {selectedList.name}
                </h2>
                <p className="mt-0.5 mb-0 text-[12px] text-[#6B6880] dark:text-[#A3A0B8] flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowMembers((v) => !v)}
                    className="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-semibold text-[#1C1B29] dark:text-[#F2F1F8] underline decoration-dotted"
                  >
                    <Users className="h-3.5 w-3.5 text-[#5B4FE0] dark:text-[#C4BDFF]" />
                    {memberCount} thành viên
                  </button>
                  <span>· Mã:</span>
                  <button
                    type="button"
                    onClick={() => onCopyInvite(selectedList.inviteCode)}
                    className="border-0 bg-transparent p-0 font-mono font-bold text-[#5B4FE0] dark:text-[#C4BDFF] underline"
                    title="Bấm để sao chép mã mời"
                  >
                    {selectedList.inviteCode}
                  </button>
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-none">
                <button
                  type="button"
                  onClick={() => {
                    const inviteLink = `${window.location.origin}/?join=${selectedList.inviteCode}`;
                    onCopyInvite(inviteLink);
                  }}
                  className="flex h-[38px] items-center gap-1.5 rounded-full border-0 bg-[#EFEDFD] dark:bg-[#2B2650] px-3 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Mời
                </button>
                <button
                  type="button"
                  aria-label="Cài đặt nhóm"
                  onClick={() => setShowSettings((v) => !v)}
                  className={`flex h-[38px] w-[38px] items-center justify-center rounded-full border-0 ${
                    showSettings
                      ? 'bg-[#5B4FE0] text-white'
                      : 'bg-[#F1F0F6] dark:bg-[#2A2838] text-[#4A475C] dark:text-[#C4C1D6]'
                  }`}
                >
                  {showSettings ? (
                    <X className="h-4 w-4" />
                  ) : (
                    <Settings2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Danh sách thành viên tham gia nhóm */}
            {showMembers && (
              <div className="rounded-[14px] bg-[#F9F8FC] dark:bg-[#171622] p-3 flex flex-col gap-2">
                <span className="text-[12px] font-bold text-[#4A475C] dark:text-[#C4C1D6]">
                  Thành viên trong nhóm ({members.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const isOwner = m.userId === selectedList.ownerId;
                    const initials = m.displayName.trim().slice(0, 2).toUpperCase() || 'TV';
                    return (
                      <span
                        key={m.userId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] py-1 pr-2.5 pl-1 text-[12px] font-medium text-[#1C1B29] dark:text-[#F2F1F8]"
                      >
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] text-[10px] font-bold text-[#4335C9] dark:text-[#C4BDFF]">
                          {initials}
                        </span>
                        <span>{m.displayName}</span>
                        {isOwner && (
                          <span className="rounded-full bg-[#FFF1E6] dark:bg-[#3A2617] px-1.5 py-0.5 text-[10px] font-semibold text-[#B4500F] dark:text-[#FFB07A]">
                            Chủ nhóm
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Badge vị trí + ngày sự kiện + đếm ngược */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedList.listType === 'trip' && selectedList.location && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8F0] dark:bg-[#193327] px-2.5 py-1 text-[12px] font-semibold text-[#1E7A4F] dark:text-[#4ADE80]">
                  <MapPin className="h-3.5 w-3.5" />
                  {selectedList.location}
                </span>
              )}

              {selectedList.eventDate ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatShortDateButton(selectedList.eventDate)}
                    {selectedList.eventTime ? ` · ${selectedList.eventTime}` : ''}
                  </span>
                  {selectedList.remindOffsetMin !== null && selectedList.eventTime && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                      <Bell className="h-3.5 w-3.5" />
                      {GROUP_REMIND_OPTIONS.find(
                        (o) => o.value === selectedList.remindOffsetMin
                      )?.label ?? 'Nhắc nhóm'}
                    </span>
                  )}
                  <span className="rounded-full bg-[#FFF1E6] dark:bg-[#3A2617] px-2.5 py-1 text-[12px] font-semibold text-[#B4500F] dark:text-[#FFB07A]">
                    {formatCountdown(selectedList.eventDate)}
                  </span>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#C9C6D8] dark:border-[#3A384D] bg-transparent px-3 py-1 text-[12px] font-medium text-[#6B6880] dark:text-[#A3A0B8]"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Đặt ngày / vị trí nhóm
                </button>
              )}
            </div>

            {selectedList.eventNote && !showSettings && (
              <p className="m-0 rounded-[12px] bg-[#F9F8FC] dark:bg-[#171622] px-3 py-2 text-[12px] text-[#4A475C] dark:text-[#C4C1D6] leading-relaxed">
                {selectedList.eventNote}
              </p>
            )}

            {/* Khung cài đặt nhóm */}
            {showSettings && (
              <form
                onSubmit={handleSaveSettings}
                className="mt-1 flex flex-col gap-2.5 border-t border-[#F1F0F6] dark:border-[#2A2838] pt-3"
              >
                <div className="grid grid-cols-2 gap-1.5 rounded-[12px] bg-[#F1F0F6] dark:bg-[#121119] p-1">
                  <button
                    type="button"
                    onClick={() => setEditType('trip')}
                    className={`flex h-[34px] items-center justify-center gap-1.5 rounded-[9px] border-0 text-[12px] ${
                      editType === 'trip'
                        ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8]'
                        : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Đi chơi
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditType('general')}
                    className={`flex h-[34px] items-center justify-center gap-1.5 rounded-[9px] border-0 text-[12px] ${
                      editType === 'general'
                        ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8]'
                        : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Nhóm chung
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Tên nhóm"
                  className="h-[44px] rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />

                {editType === 'trip' && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex h-[44px] items-center gap-2 rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3">
                      <MapPin className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
                      <input
                        type="text"
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        placeholder="Vị trí (Đà Lạt, Vũng Tàu, Đà Nẵng...)"
                        className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-medium text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                      />
                    </div>
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                      {VIETNAM_HOTSPOTS.map((d) => (
                        <button
                          key={d.name}
                          type="button"
                          onClick={() => setEditLocation(d.name)}
                          className={`h-[28px] flex-none rounded-full px-2.5 text-[11px] font-medium ${
                            editLocation === d.name
                              ? 'border-0 bg-[#5B4FE0] text-white'
                              : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#4A475C] dark:text-[#C4C1D6]'
                          }`}
                        >
                          {d.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5 rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-2.5 h-[44px]">
                    <Calendar className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
                    <input
                      type="date"
                      value={editDate}
                      onChange={(e) => {
                        setEditDate(e.target.value);
                        if (!e.target.value) {
                          setEditTime('');
                          setEditRemind(null);
                        }
                      }}
                      className="min-w-0 flex-1 border-0 bg-transparent text-[12px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-2.5 h-[44px]">
                    <Clock className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
                    <input
                      type="time"
                      disabled={!editDate}
                      value={editTime}
                      onChange={(e) => {
                        setEditTime(e.target.value);
                        if (e.target.value && editRemind === null) {
                          setEditRemind(60);
                        }
                      }}
                      className="min-w-0 flex-1 border-0 bg-transparent text-[12px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none disabled:opacity-40"
                    />
                  </div>
                </div>

                {/* Cài đặt thông báo nhắc cả nhóm */}
                <div className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#4A475C] dark:text-[#C4C1D6]">
                    <Bell className="h-3.5 w-3.5 text-[#5B4FE0] dark:text-[#C4BDFF]" />
                    Thông báo nhắc cả nhóm
                    {(!editDate || !editTime) && (
                      <span className="font-normal text-[#8A8798]">(chọn ngày &amp; giờ)</span>
                    )}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GROUP_REMIND_OPTIONS.map((opt) => {
                      const canPick = Boolean(editDate && editTime);
                      const on = canPick
                        ? editRemind === opt.value
                        : opt.value === null;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          disabled={!canPick && opt.value !== null}
                          onClick={() => setEditRemind(opt.value)}
                          className={`h-[32px] rounded-full px-2.5 text-[12px] font-semibold disabled:opacity-40 ${
                            on
                              ? 'border border-[#5B4FE0] bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white'
                              : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#171622] text-[#1C1B29] dark:text-[#F2F1F8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú chung (điểm tập trung, giờ xuất phát, chi phí...)"
                  className="resize-none rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 py-2 text-[13px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onDeleteOrLeaveList(selectedList)}
                    className="flex h-[42px] items-center gap-1.5 rounded-[12px] border-0 bg-[#FDECEC] dark:bg-[#3B1A1D] px-3.5 text-[13px] font-semibold text-[#B42318] dark:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-4 w-4" />
                    {selectedList.ownerId === userId ? 'Xoá nhóm' : 'Rời nhóm'}
                  </button>
                  <button
                    type="submit"
                    className="h-[42px] flex-1 rounded-[12px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-[13px] font-bold text-white"
                  >
                    Lưu cài đặt
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Thanh chuyển mục: (Địa điểm nếu là Đi chơi) | Công việc | Chuẩn bị đồ */}
          <div
            role="tablist"
            className={`grid gap-1 rounded-[16px] bg-[#ECEAF3] dark:bg-[#1E1D29] p-1 ${
              selectedList.listType === 'trip' ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {selectedList.listType === 'trip' && (
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === 'place'}
                onClick={() => setActiveSection('place')}
                className={`flex h-[40px] items-center justify-center gap-1 rounded-[12px] border-0 text-[12px] transition-all ${
                  activeSection === 'place'
                    ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                    : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Địa điểm ({placeItems.length})
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'task'}
              onClick={() => setActiveSection('task')}
              className={`flex h-[40px] items-center justify-center gap-1 rounded-[12px] border-0 text-[12px] transition-all ${
                activeSection === 'task'
                  ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                  : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Việc ({taskItems.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'packing'}
              onClick={() => setActiveSection('packing')}
              className={`flex h-[40px] items-center justify-center gap-1 rounded-[12px] border-0 text-[12px] transition-all ${
                activeSection === 'packing'
                  ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                  : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              Đồ mang ({packingItems.length})
            </button>
          </div>

          {/* Gợi ý chỗ hot theo vị trí khi ở tab Địa điểm */}
          {activeSection === 'place' && selectedList.listType === 'trip' && (
            <div className="rounded-[18px] border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] p-3.5">
              {matchedHotspots ? (
                <>
                  <div className="mb-2 flex items-center gap-1.5 text-[12px] font-bold text-[#4335C9] dark:text-[#C4BDFF]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Gợi ý chỗ hot tại {matchedHotspots.name} (bấm để chọn):</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedHotspots.spots
                      .filter(
                        (spot) =>
                          !placeItems.some(
                            (it) => it.title.toLowerCase() === spot.toLowerCase()
                          )
                      )
                      .map((spot) => (
                        <button
                          key={spot}
                          type="button"
                          onClick={() => void onAddItem(spot, 'place', null)}
                          className="h-[32px] rounded-full border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[12px] font-medium text-[#1C1B29] dark:text-[#F2F1F8] hover:border-[#5B4FE0]"
                        >
                          + {spot}
                        </button>
                      ))}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                  <span>
                    Chọn vị trí (vd: Đà Lạt, Vũng Tàu, Phú Quốc...) để xem gợi ý chỗ hot, hoặc tự nhập bên dưới!
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSettings(true)}
                    className="flex-none rounded-full border-0 bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[11px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]"
                  >
                    Chọn vị trí
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Gợi ý nhanh khi ở mục Chuẩn bị đồ */}
          {activeSection === 'packing' && (
            <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
              {PACKING_SUGGESTIONS.filter(
                (s) =>
                  !packingItems.some(
                    (it) => it.title.toLowerCase() === s.toLowerCase()
                  )
              ).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void onAddItem(suggestion, 'packing', null)}
                  className="h-[32px] flex-none rounded-full border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] px-3 text-[12px] font-medium text-[#4A475C] dark:text-[#C4C1D6]"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Ô tự nhập địa điểm / công việc / đồ mang */}
          <form
            onSubmit={handleAddItem}
            className="flex flex-col gap-2 rounded-[20px] bg-white dark:bg-[#1E1D29] p-2 shadow-[0_2px_8px_rgba(28,27,41,0.06)]"
          >
            <div className="flex items-center gap-2 pl-2">
              <input
                type="text"
                value={newItemTitle}
                onChange={(e) => setNewItemTitle(e.target.value)}
                placeholder={
                  activeSection === 'place'
                    ? 'Tự nhập địa điểm muốn đi (vd: Quán cà phê Túi Mơ To)...'
                    : activeSection === 'packing'
                      ? 'Thêm đồ cần mang (vd: Áo ấm, máy ảnh)...'
                      : `Thêm việc cho "${selectedList.name}"...`
                }
                className="h-[40px] min-w-0 flex-1 border-0 bg-transparent text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] outline-none"
              />
              <button
                type="submit"
                disabled={!newItemTitle.trim()}
                aria-label="Thêm mục"
                className="flex h-10 w-10 flex-none items-center justify-center rounded-full border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
              </button>
            </div>

            {activeSection === 'task' && newItemTitle.trim() && (
              <div className="flex items-center gap-2 border-t border-[#F1F0F6] dark:border-[#2A2838] px-2 pt-2 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                <Calendar className="h-3.5 w-3.5 text-[#5B4FE0] dark:text-[#C4BDFF]" />
                <span>Hạn chót (tuỳ chọn):</span>
                <input
                  type="date"
                  value={newItemDueDate}
                  onChange={(e) => setNewItemDueDate(e.target.value)}
                  className="border-0 bg-transparent text-[12px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />
              </div>
            )}
          </form>

          {/* Danh sách các mục */}
          <div className="flex flex-col gap-2">
            {visibleItems.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[#6B6880] dark:text-[#A3A0B8]">
                {activeSection === 'place'
                  ? 'Chưa chọn địa điểm nào. Bấm vào gợi ý hot ở trên hoặc tự điền nhé 📍'
                  : activeSection === 'packing'
                    ? 'Chưa có đồ nào cần chuẩn bị. Bấm gợi ý ở trên hoặc tự thêm nhé 🎒'
                    : 'Chưa có công việc nào. Thêm việc đầu tiên cho cả nhóm nhé ✨'}
              </p>
            ) : (
              visibleItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 rounded-[18px] bg-white dark:bg-[#1E1D29] px-3.5 py-3 shadow-[0_1px_2px_rgba(28,27,41,0.06)] transition-opacity ${
                    item.done ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    aria-label={item.done ? 'Bỏ xong' : 'Đánh dấu xong'}
                    onClick={() => void onToggleItem(item)}
                    className="-m-2 flex h-[44px] w-[44px] flex-none items-center justify-center border-0 bg-transparent"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                        item.done
                          ? 'border-[#5B4FE0] bg-[#5B4FE0] dark:border-[#6A5CF5] dark:bg-[#6A5CF5]'
                          : 'border-[#C9C6D8] dark:border-[#55526A]'
                      }`}
                    >
                      {item.done && (
                        <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
                      )}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`m-0 text-[15px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] ${
                        item.done ? 'line-through' : ''
                      }`}
                    >
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px]">
                      {item.dueDate && (
                        <span className="text-[#5B4FE0] dark:text-[#C4BDFF] font-medium">
                          📅 {formatShortDateButton(item.dueDate)}
                        </span>
                      )}
                      {item.done && item.doneByName && (
                        <span className="text-[#2E9E6A] dark:text-[#4ADE80]">
                          ✓{' '}
                          {activeSection === 'place'
                            ? 'Đã check-in cùng'
                            : activeSection === 'packing'
                              ? 'Đã chuẩn bị bởi'
                              : 'Xong bởi'}{' '}
                          {item.doneByName}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Xoá mục"
                    onClick={() => void onDeleteItem(item.id)}
                    className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border-0 bg-transparent text-[#8A8798] hover:text-[#B42318]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
