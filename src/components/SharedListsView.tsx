import { useEffect, useState, type FormEvent } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import {
  Backpack,
  Calendar,
  Check,
  ClipboardList,
  Link2,
  Plus,
  Settings2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  SharedItemSection,
  SharedList,
  SharedListItem,
} from '../hooks/useSharedLists';
import {
  formatShortDateButton,
  fromDateString,
  getTodayDateString,
} from '../lib/dateUtils';

interface SharedListsViewProps {
  isLoggedIn: boolean;
  userId: string | null;
  lists: SharedList[];
  selectedListId: string | null;
  items: SharedListItem[];
  memberCount: number;
  onSelectList: (id: string) => void;
  onCreateList: (name: string, eventDate: string | null) => Promise<void>;
  onUpdateListSettings: (
    listId: string,
    patch: { name: string; eventDate: string | null; eventNote: string }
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
  const [newListDate, setNewListDate] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showCreateBox, setShowCreateBox] = useState(false);

  const [activeSection, setActiveSection] = useState<SharedItemSection>('task');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDueDate, setNewItemDueDate] = useState('');

  // Form cài đặt ngày & ghi chú cho nhóm
  const [showSettings, setShowSettings] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');

  const selectedList = lists.find((l) => l.id === selectedListId) ?? null;

  useEffect(() => {
    if (selectedList) {
      setEditName(selectedList.name);
      setEditDate(selectedList.eventDate ?? '');
      setEditNote(selectedList.eventNote ?? '');
    }
    setShowSettings(false);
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
            Tạo nhóm như &ldquo;Đi Đà Lạt&rdquo;, đặt ngày đi, lập list chuẩn bị đồ và mời bạn bè cùng tick theo thời gian thực.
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
    await onCreateList(newListName, newListDate || null);
    setNewListName('');
    setNewListDate('');
    setShowCreateBox(false);
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    const raw = joinCode.trim();
    const extracted = raw.includes('join=')
      ? new URL(raw).searchParams.get('join') ?? raw
      : raw;
    const ok = await onJoinByCode(extracted);
    if (ok) {
      setJoinCode('');
      setShowCreateBox(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedList || !editName.trim()) return;
    await onUpdateListSettings(selectedList.id, {
      name: editName,
      eventDate: editDate || null,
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

  const taskItems = items.filter((i) => i.section === 'task');
  const packingItems = items.filter((i) => i.section === 'packing');
  const visibleItems = activeSection === 'task' ? taskItems : packingItems;
  const doneInSection = visibleItems.filter((i) => i.done).length;

  return (
    <div className="flex flex-col pt-5 pb-6">
      <header className="flex items-center justify-between">
        <div>
          <span className="text-[14px] font-medium text-[#6B6880] dark:text-[#A3A0B8]">
            Cùng bạn bè
          </span>
          <h1 className="m-0 text-[28px] font-bold tracking-[-0.5px] leading-tight text-[#1C1B29] dark:text-[#F2F1F8]">
            Danh sách chung
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateBox((v) => !v)}
          aria-label="Tạo hoặc tham gia danh sách"
          className="flex h-[44px] w-[44px] items-center justify-center rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white"
        >
          <Plus className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </header>

      {/* Form tạo mới (có chọn ngày) hoặc nhập mã mời */}
      {(showCreateBox || lists.length === 0) && (
        <section className="mt-4 flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
          <form onSubmit={handleCreate} className="flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="Tên nhóm mới (vd: Đi Đà Lạt)"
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
                className={`h-[38px] flex-none rounded-full px-4 text-[13px] transition-colors ${
                  active
                    ? 'border-0 bg-[#1C1B29] text-white dark:bg-[#F2F1F8] dark:text-[#121119] font-semibold'
                    : 'border border-[#E4E2EE] dark:border-[#34324A] bg-white dark:bg-[#1E1D29] text-[#1C1B29] dark:text-[#F2F1F8] font-medium'
                }`}
              >
                {list.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Nội dung nhóm đang chọn */}
      {selectedList && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Thẻ thông tin nhóm + ngày sự kiện + nút cài đặt / mời bạn */}
          <div className="flex flex-col gap-2.5 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="m-0 text-[18px] font-bold text-[#1C1B29] dark:text-[#F2F1F8] truncate">
                  {selectedList.name}
                </h2>
                <p className="mt-0.5 mb-0 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                  {memberCount} thành viên · {doneInSection}/{visibleItems.length} xong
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
                  aria-label="Cài đặt ngày & ghi chú nhóm"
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

            {/* Hiển thị ngày sự kiện + đếm ngược + ghi chú nhóm */}
            {selectedList.eventDate ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEDFD] dark:bg-[#2B2650] px-2.5 py-1 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatShortDateButton(selectedList.eventDate)}
                </span>
                <span className="rounded-full bg-[#FFF1E6] dark:bg-[#3A2617] px-2.5 py-1 text-[12px] font-semibold text-[#B4500F] dark:text-[#FFB07A]">
                  {formatCountdown(selectedList.eventDate)}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="self-start inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#C9C6D8] dark:border-[#3A384D] bg-transparent px-3 py-1 text-[12px] font-medium text-[#6B6880] dark:text-[#A3A0B8]"
              >
                <Calendar className="h-3.5 w-3.5" />
                Đặt ngày sự kiện cho nhóm
              </button>
            )}

            {selectedList.eventNote && !showSettings && (
              <p className="m-0 rounded-[12px] bg-[#F9F8FC] dark:bg-[#171622] px-3 py-2 text-[12px] text-[#4A475C] dark:text-[#C4C1D6] leading-relaxed">
                {selectedList.eventNote}
              </p>
            )}

            {/* Khung cài đặt nhóm (Tên, Ngày sự kiện, Ghi chú, Xoá/Rời nhóm) */}
            {showSettings && (
              <form
                onSubmit={handleSaveSettings}
                className="mt-1 flex flex-col gap-2.5 border-t border-[#F1F0F6] dark:border-[#2A2838] pt-3"
              >
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Tên nhóm"
                  className="h-[44px] rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                />
                <div className="flex items-center gap-2 rounded-[12px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 h-[44px]">
                  <Calendar className="h-4 w-4 text-[#5B4FE0] dark:text-[#C4BDFF] flex-none" />
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="min-w-0 flex-1 border-0 bg-transparent text-[13px] font-semibold text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
                  />
                  {editDate && (
                    <button
                      type="button"
                      onClick={() => setEditDate('')}
                      className="border-0 bg-transparent text-[12px] font-semibold text-[#5B4FE0] dark:text-[#C4BDFF]"
                    >
                      Xoá
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú chung (vd: Điểm tập trung, giờ xuất phát, chi phí...)"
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
                    Lưu cài đặt nhóm
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Thanh chuyển 2 mục: Công việc | Chuẩn bị đồ */}
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1 rounded-[16px] bg-[#ECEAF3] dark:bg-[#1E1D29] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'task'}
              onClick={() => setActiveSection('task')}
              className={`flex h-[40px] items-center justify-center gap-1.5 rounded-[12px] border-0 text-[13px] transition-all ${
                activeSection === 'task'
                  ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                  : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              Công việc ({taskItems.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === 'packing'}
              onClick={() => setActiveSection('packing')}
              className={`flex h-[40px] items-center justify-center gap-1.5 rounded-[12px] border-0 text-[13px] transition-all ${
                activeSection === 'packing'
                  ? 'bg-white dark:bg-[#2B293B] font-bold text-[#1C1B29] dark:text-[#F2F1F8] shadow-[0_1px_3px_rgba(28,27,41,0.12)]'
                  : 'bg-transparent font-medium text-[#6B6880] dark:text-[#A3A0B8]'
              }`}
            >
              <Backpack className="h-4 w-4" />
              Chuẩn bị đồ ({packingItems.length})
            </button>
          </div>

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

          {/* Ô thêm mục mới */}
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
                  activeSection === 'packing'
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
                {activeSection === 'packing'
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
                          ✓ {activeSection === 'packing' ? 'Đã chuẩn bị bởi' : 'Xong bởi'}{' '}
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
