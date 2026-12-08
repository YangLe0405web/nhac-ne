import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export interface SharedList {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  createdAt: string;
}

export interface SharedListItem {
  id: string;
  listId: string;
  title: string;
  done: boolean;
  doneByName: string | null;
  createdAt: string;
}

export function useSharedLists(
  userId: string | null,
  displayName: string,
  onNotify?: (msg: string) => void
) {
  const [lists, setLists] = useState<SharedList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [items, setItems] = useState<SharedListItem[]>([]);
  const [memberCount, setMemberCount] = useState<number>(1);
  const [loading, setLoading] = useState(false);

  const loadLists = useCallback(async () => {
    if (!supabase || !userId) {
      setLists([]);
      setSelectedListId(null);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('shared_lists')
        .select('id, name, owner_id, invite_code, created_at')
        .order('created_at', { ascending: true });

      if (error) throw error;
      const mapped: SharedList[] = (data ?? []).map((row) => ({
        id: row.id as string,
        name: row.name as string,
        ownerId: row.owner_id as string,
        inviteCode: row.invite_code as string,
        createdAt: row.created_at as string,
      }));
      setLists(mapped);
      setSelectedListId((prev) =>
        prev && mapped.some((l) => l.id === prev) ? prev : mapped[0]?.id ?? null
      );
    } catch {
      // Bảng có thể chưa chạy migration 004
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const loadListDetails = useCallback(async (listId: string | null) => {
    if (!supabase || !listId) {
      setItems([]);
      setMemberCount(1);
      return;
    }
    const [itemsRes, membersRes] = await Promise.all([
      supabase
        .from('shared_list_items')
        .select('id, list_id, title, done, done_by_name, created_at')
        .eq('list_id', listId)
        .order('created_at', { ascending: true }),
      supabase
        .from('shared_list_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('list_id', listId),
    ]);

    if (!itemsRes.error && itemsRes.data) {
      setItems(
        itemsRes.data.map((row) => ({
          id: row.id as string,
          listId: row.list_id as string,
          title: row.title as string,
          done: Boolean(row.done),
          doneByName: (row.done_by_name as string | null) ?? null,
          createdAt: row.created_at as string,
        }))
      );
    }
    if (!membersRes.error && typeof membersRes.count === 'number') {
      setMemberCount(membersRes.count);
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  useEffect(() => {
    void loadListDetails(selectedListId);
  }, [selectedListId, loadListDetails]);

  // Realtime cho danh sách đang mở
  useEffect(() => {
    const client = supabase;
    if (!client || !selectedListId) return;

    const channel = client
      .channel(`shared-items-${selectedListId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'shared_list_items',
          filter: `list_id=eq.${selectedListId}`,
        },
        () => {
          void loadListDetails(selectedListId);
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [selectedListId, loadListDetails]);

  const createList = useCallback(
    async (name: string) => {
      if (!supabase || !userId || !name.trim()) return;
      const { data, error } = await supabase
        .from('shared_lists')
        .insert({ name: name.trim(), owner_id: userId })
        .select('id, name, owner_id, invite_code, created_at')
        .single();
      if (error) {
        onNotify?.('Không tạo được danh sách. Hãy chạy SQL 004_phase5_advanced.sql trước nhé.');
        return;
      }
      const created: SharedList = {
        id: data.id as string,
        name: data.name as string,
        ownerId: data.owner_id as string,
        inviteCode: data.invite_code as string,
        createdAt: data.created_at as string,
      };
      setLists((prev) => [...prev, created]);
      setSelectedListId(created.id);
      onNotify?.(`Đã tạo danh sách "${created.name}"`);
    },
    [userId, onNotify]
  );

  const joinByCode = useCallback(
    async (inviteCode: string) => {
      if (!supabase || !userId || !inviteCode.trim()) return false;
      const { data, error } = await supabase.rpc('join_shared_list', {
        p_invite_code: inviteCode.trim(),
      });
      if (error) {
        onNotify?.(error.message || 'Mã mời không hợp lệ.');
        return false;
      }
      await loadLists();
      if (typeof data === 'string') {
        setSelectedListId(data);
      }
      onNotify?.('Đã tham gia danh sách chung! 🎉');
      return true;
    },
    [userId, loadLists, onNotify]
  );

  const addItem = useCallback(
    async (title: string) => {
      if (!supabase || !userId || !selectedListId || !title.trim()) return;
      const { error } = await supabase.from('shared_list_items').insert({
        list_id: selectedListId,
        title: title.trim(),
        created_by: userId,
      });
      if (error) {
        onNotify?.('Không thể thêm việc vào danh sách chung.');
        return;
      }
      await loadListDetails(selectedListId);
    },
    [userId, selectedListId, loadListDetails, onNotify]
  );

  const toggleItem = useCallback(
    async (item: SharedListItem) => {
      if (!supabase) return;
      const nextDone = !item.done;
      const nextDoneBy = nextDone ? displayName : null;

      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, done: nextDone, doneByName: nextDoneBy } : i
        )
      );

      const { error } = await supabase
        .from('shared_list_items')
        .update({ done: nextDone, done_by_name: nextDoneBy })
        .eq('id', item.id);

      if (error) {
        await loadListDetails(item.listId);
      }
    },
    [displayName, loadListDetails]
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      if (!supabase || !selectedListId) return;
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      await supabase.from('shared_list_items').delete().eq('id', itemId);
    },
    [selectedListId]
  );

  const deleteOrLeaveList = useCallback(
    async (list: SharedList) => {
      if (!supabase || !userId) return;
      if (list.ownerId === userId) {
        await supabase.from('shared_lists').delete().eq('id', list.id);
        onNotify?.(`Đã xoá danh sách "${list.name}"`);
      } else {
        await supabase
          .from('shared_list_members')
          .delete()
          .eq('list_id', list.id)
          .eq('user_id', userId);
        onNotify?.(`Đã rời khỏi "${list.name}"`);
      }
      await loadLists();
    },
    [userId, loadLists, onNotify]
  );

  return {
    lists,
    selectedListId,
    setSelectedListId,
    items,
    memberCount,
    loading,
    createList,
    joinByCode,
    addItem,
    toggleItem,
    deleteItem,
    deleteOrLeaveList,
  };
}
