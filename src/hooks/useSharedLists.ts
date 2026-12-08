import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export type SharedItemSection = 'task' | 'packing' | 'place';
export type SharedListType = 'general' | 'trip';

export interface SharedList {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  listType: SharedListType;
  location: string;
  eventDate: string | null; // YYYY-MM-DD
  eventTime: string | null; // HH:mm
  remindOffsetMin: number | null;
  eventNote: string;
  createdAt: string;
}

export interface SharedListItem {
  id: string;
  listId: string;
  title: string;
  section: SharedItemSection;
  dueDate: string | null;
  done: boolean;
  doneByName: string | null;
  createdAt: string;
}

export interface SharedListMember {
  userId: string;
  displayName: string;
  joinedAt: string;
}

export function useSharedLists(
  userId: string | null,
  displayName: string,
  onNotify?: (msg: string) => void
) {
  const [lists, setLists] = useState<SharedList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [items, setItems] = useState<SharedListItem[]>([]);
  const [members, setMembers] = useState<SharedListMember[]>([]);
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
        .select(
          'id, name, owner_id, invite_code, list_type, location, event_date, event_time, remind_offset_min, event_note, created_at'
        )
        .order('created_at', { ascending: true });

      if (error) throw error;
      const mapped: SharedList[] = (data ?? []).map((row) => ({
        id: row.id as string,
        name: row.name as string,
        ownerId: row.owner_id as string,
        inviteCode: row.invite_code as string,
        listType: (row.list_type === 'trip' ? 'trip' : 'general') as SharedListType,
        location: (row.location as string | null) ?? '',
        eventDate: (row.event_date as string | null) ?? null,
        eventTime: row.event_time ? String(row.event_time).slice(0, 5) : null,
        remindOffsetMin:
          typeof row.remind_offset_min === 'number'
            ? row.remind_offset_min
            : null,
        eventNote: (row.event_note as string | null) ?? '',
        createdAt: row.created_at as string,
      }));
      setLists(mapped);
      setSelectedListId((prev) =>
        prev && mapped.some((l) => l.id === prev) ? prev : mapped[0]?.id ?? null
      );
    } catch {
      // Bảng có thể chưa chạy migration 004/005/006
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const loadListDetails = useCallback(async (listId: string | null) => {
    if (!supabase || !listId) {
      setItems([]);
      setMembers([]);
      return;
    }
    const [itemsRes, membersRes] = await Promise.all([
      supabase
        .from('shared_list_items')
        .select('id, list_id, title, section, due_date, done, done_by_name, created_at')
        .eq('list_id', listId)
        .order('created_at', { ascending: true }),
      supabase
        .from('shared_list_members')
        .select('user_id, display_name, joined_at')
        .eq('list_id', listId)
        .order('joined_at', { ascending: true }),
    ]);

    if (!itemsRes.error && itemsRes.data) {
      setItems(
        itemsRes.data.map((row) => {
          const rawSection = row.section as string | null;
          const section: SharedItemSection =
            rawSection === 'packing'
              ? 'packing'
              : rawSection === 'place'
                ? 'place'
                : 'task';
          return {
            id: row.id as string,
            listId: row.list_id as string,
            title: row.title as string,
            section,
            dueDate: (row.due_date as string | null) ?? null,
            done: Boolean(row.done),
            doneByName: (row.done_by_name as string | null) ?? null,
            createdAt: row.created_at as string,
          };
        })
      );
    }
    if (!membersRes.error && membersRes.data) {
      setMembers(
        membersRes.data.map((row) => ({
          userId: row.user_id as string,
          displayName: (row.display_name as string | null) || 'Thành viên',
          joinedAt: row.joined_at as string,
        }))
      );
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  useEffect(() => {
    void loadListDetails(selectedListId);
  }, [selectedListId, loadListDetails]);

  useEffect(() => {
    const client = supabase;
    if (!client || !selectedListId) return;

    const channel = client
      .channel(`shared-sync-${selectedListId}`)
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
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'shared_lists',
          filter: `id=eq.${selectedListId}`,
        },
        () => {
          void loadLists();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [selectedListId, loadListDetails, loadLists]);

  const createList = useCallback(
    async (
      name: string,
      eventDate: string | null = null,
      listType: SharedListType = 'general',
      location = ''
    ) => {
      if (!supabase || !userId || !name.trim()) return;
      const { data, error } = await supabase
        .from('shared_lists')
        .insert({
          name: name.trim(),
          owner_id: userId,
          list_type: listType,
          location: location.trim(),
          event_date: eventDate || null,
        })
        .select(
          'id, name, owner_id, invite_code, list_type, location, event_date, event_time, remind_offset_min, event_note, created_at'
        )
        .single();
      if (error) {
        onNotify?.(
          'Không tạo được nhóm. Hãy chạy SQL 007_shared_list_reminders.sql trên Supabase trước nhé.'
        );
        return;
      }
      const created: SharedList = {
        id: data.id as string,
        name: data.name as string,
        ownerId: data.owner_id as string,
        inviteCode: data.invite_code as string,
        listType: (data.list_type === 'trip' ? 'trip' : 'general') as SharedListType,
        location: (data.location as string | null) ?? '',
        eventDate: (data.event_date as string | null) ?? null,
        eventTime: data.event_time ? String(data.event_time).slice(0, 5) : null,
        remindOffsetMin:
          typeof data.remind_offset_min === 'number'
            ? data.remind_offset_min
            : null,
        eventNote: (data.event_note as string | null) ?? '',
        createdAt: data.created_at as string,
      };
      setLists((prev) => [...prev, created]);
      setSelectedListId(created.id);
      onNotify?.(`Đã tạo nhóm "${created.name}"`);
    },
    [userId, onNotify]
  );

  const updateListSettings = useCallback(
    async (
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
    ) => {
      if (!supabase) return;
      const normalizedTime = patch.eventDate && patch.eventTime ? patch.eventTime : null;
      const normalizedRemind = normalizedTime ? patch.remindOffsetMin : null;

      const { error } = await supabase
        .from('shared_lists')
        .update({
          name: patch.name.trim(),
          list_type: patch.listType,
          location: patch.location.trim(),
          event_date: patch.eventDate || null,
          event_time: normalizedTime,
          remind_offset_min: normalizedRemind,
          event_note: patch.eventNote.trim(),
        })
        .eq('id', listId);

      if (error) {
        onNotify?.('Chưa lưu được cài đặt nhóm. Hãy chạy SQL 007 trên Supabase nhé.');
        return;
      }

      setLists((prev) =>
        prev.map((l) =>
          l.id === listId
            ? {
                ...l,
                name: patch.name.trim(),
                listType: patch.listType,
                location: patch.location.trim(),
                eventDate: patch.eventDate || null,
                eventTime: normalizedTime,
                remindOffsetMin: normalizedRemind,
                eventNote: patch.eventNote.trim(),
              }
            : l
        )
      );
      onNotify?.('Đã cập nhật thông tin & thông báo nhóm!');
    },
    [onNotify]
  );

  const joinByCode = useCallback(
    async (inviteCode: string) => {
      if (!supabase || !userId || !inviteCode.trim()) return false;
      const cleanedCode = inviteCode.trim().toLowerCase();
      const { data, error } = await supabase.rpc('join_shared_list', {
        p_invite_code: cleanedCode,
      });
      if (error) {
        onNotify?.(
          error.message ||
            'Mã mời không tồn tại hoặc chưa chạy SQL 004_phase5_advanced.sql.'
        );
        return false;
      }
      await loadLists();
      if (typeof data === 'string') {
        setSelectedListId(data);
      }
      onNotify?.('Đã tham gia nhóm chung thành công! 🎉');
      return true;
    },
    [userId, loadLists, onNotify]
  );

  const addItem = useCallback(
    async (
      title: string,
      section: SharedItemSection = 'task',
      dueDate: string | null = null
    ) => {
      if (!supabase || !userId || !selectedListId || !title.trim()) return;
      const { error } = await supabase.from('shared_list_items').insert({
        list_id: selectedListId,
        title: title.trim(),
        section,
        due_date: dueDate || null,
        created_by: userId,
      });
      if (error) {
        onNotify?.('Không thể thêm mục. Hãy chạy SQL 006 trên Supabase trước nhé.');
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
    members,
    memberCount: members.length || 1,
    loading,
    createList,
    updateListSettings,
    joinByCode,
    addItem,
    toggleItem,
    deleteItem,
    deleteOrLeaveList,
  };
}
