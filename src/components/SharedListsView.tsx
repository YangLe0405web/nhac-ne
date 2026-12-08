import { useState, type FormEvent } from 'react';
import { Check, Link2, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import type { SharedList, SharedListItem } from '../hooks/useSharedLists';

interface SharedListsViewProps {
  isLoggedIn: boolean;
  userId: string | null;
  lists: SharedList[];
  selectedListId: string | null;
  items: SharedListItem[];
  memberCount: number;
  onSelectList: (id: string) => void;
  onCreateList: (name: string) => Promise<void>;
  onJoinByCode: (code: string) => Promise<boolean>;
  onAddItem: (title: string) => Promise<void>;
  onToggleItem: (item: SharedListItem) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onDeleteOrLeaveList: (list: SharedList) => Promise<void>;
  onCopyInvite: (link: string) => void;
  onOpenLogin: () => void;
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
  onJoinByCode,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onDeleteOrLeaveList,
  onCopyInvite,
  onOpenLogin,
}: SharedListsViewProps) {
  const [newListName, setNewListName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [showCreateBox, setShowCreateBox] = useState(false);

  const selectedList = lists.find((l) => l.id === selectedListId) ?? null;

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
            Tạo danh sách như &ldquo;Đi Đà Lạt&rdquo;, mời bạn bè bằng link và cùng tick việc theo thời gian thực.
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
    await onCreateList(newListName);
    setNewListName('');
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

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;
    await onAddItem(newItemTitle);
    setNewItemTitle('');
  };

  const doneCount = items.filter((i) => i.done).length;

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

      {/* Form tạo mới hoặc nhập mã mời */}
      {(showCreateBox || lists.length === 0) && (
        <section className="mt-4 flex flex-col gap-3 rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Tên danh sách mới (vd: Đi Đà Lạt)"
              className="h-[44px] min-w-0 flex-1 rounded-[14px] border border-[#E4E2EE] dark:border-[#34324A] bg-[#F9F8FC] dark:bg-[#171622] px-3 text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] outline-none"
            />
            <button
              type="submit"
              disabled={!newListName.trim()}
              className="h-[44px] rounded-[14px] border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] px-4 text-[13px] font-bold text-white disabled:opacity-45"
            >
              Tạo
            </button>
          </form>

          <form onSubmit={handleJoin} className="flex gap-2">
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

      {/* Dải chọn danh sách */}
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

      {/* Nội dung danh sách đang chọn */}
      {selectedList && (
        <div className="mt-4 flex flex-col gap-3">
          {/* Thẻ thông tin + nút mời bạn bè */}
          <div className="flex items-center justify-between rounded-[20px] bg-white dark:bg-[#1E1D29] p-4 shadow-[0_1px_2px_rgba(28,27,41,0.06)]">
            <div>
              <h2 className="m-0 text-[17px] font-bold text-[#1C1B29] dark:text-[#F2F1F8]">
                {selectedList.name}
              </h2>
              <p className="mt-0.5 mb-0 text-[12px] text-[#6B6880] dark:text-[#A3A0B8]">
                {memberCount} thành viên · {doneCount}/{items.length} việc xong
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const inviteLink = `${window.location.origin}/?join=${selectedList.inviteCode}`;
                  onCopyInvite(inviteLink);
                }}
                className="flex h-[38px] items-center gap-1.5 rounded-full border-0 bg-[#EFEDFD] dark:bg-[#2B2650] px-3 text-[12px] font-semibold text-[#4335C9] dark:text-[#C4BDFF]"
              >
                <Link2 className="h-3.5 w-3.5" />
                Mời bạn
              </button>
              <button
                type="button"
                aria-label={
                  selectedList.ownerId === userId ? 'Xoá danh sách' : 'Rời danh sách'
                }
                onClick={() => void onDeleteOrLeaveList(selectedList)}
                className="flex h-[38px] w-[38px] items-center justify-center rounded-full border-0 bg-[#FDECEC] dark:bg-[#3B1A1D] text-[#B42318] dark:text-[#FCA5A5]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Ô thêm việc vào danh sách chung */}
          <form
            onSubmit={handleAddItem}
            className="flex h-[48px] items-center gap-2 rounded-full bg-white dark:bg-[#1E1D29] pl-4 pr-1.5 shadow-[0_2px_8px_rgba(28,27,41,0.06)]"
          >
            <input
              type="text"
              value={newItemTitle}
              onChange={(e) => setNewItemTitle(e.target.value)}
              placeholder={`Thêm việc vào "${selectedList.name}"...`}
              className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-[#1C1B29] dark:text-[#F2F1F8] placeholder:text-[#8A8798] outline-none"
            />
            <button
              type="submit"
              disabled={!newItemTitle.trim()}
              aria-label="Thêm mục"
              className="flex h-9 w-9 flex-none items-center justify-center rounded-full border-0 bg-[#5B4FE0] dark:bg-[#6A5CF5] text-white disabled:opacity-40"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </form>

          {/* Danh sách việc */}
          <div className="flex flex-col gap-2">
            {items.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[#6B6880] dark:text-[#A3A0B8]">
                Chưa có mục nào. Thêm việc đầu tiên cho cả nhóm nhé ✨
              </p>
            ) : (
              items.map((item) => (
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
                    {item.done && item.doneByName && (
                      <p className="mt-0.5 mb-0 text-[12px] text-[#2E9E6A] dark:text-[#4ADE80]">
                        ✓ Xong bởi {item.doneByName}
                      </p>
                    )}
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
