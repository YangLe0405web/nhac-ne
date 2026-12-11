import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlarmOverlay } from './components/AlarmOverlay';
import { BottomNav } from './components/BottomNav';
import { LeaderboardView } from './components/LeaderboardView';
import { LocalMigrationModal } from './components/LocalMigrationModal';
import { LoginScreen } from './components/LoginScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { PushPromptBanner } from './components/PushPromptBanner';
import { QuickAddBar } from './components/QuickAddBar';
import { SettingsView } from './components/SettingsView';
import { SharedListsView } from './components/SharedListsView';
import { TaskEditSheet } from './components/TaskEditSheet';
import { TodayView } from './components/TodayView';
import { UndoToast, type ToastState } from './components/UndoToast';
import { WeeklySummaryModal } from './components/WeeklySummaryModal';
import { WeekView } from './components/WeekView';
import { useAlarmScheduler } from './hooks/useAlarmScheduler';
import { useAuth } from './hooks/useAuth';
import { usePreferences } from './hooks/usePreferences';
import { usePushNotifications } from './hooks/usePushNotifications';
import { useSharedLists } from './hooks/useSharedLists';
import { useTasks } from './hooks/useTasks';
import { useTheme } from './hooks/useTheme';
import { unlockAlarmAudio } from './lib/alarmAudio';
import {
  calculateStreak,
  formatWeekRangeLabel,
  getTodayDateString,
  getWeekDays,
} from './lib/dateUtils';
import {
  discardLocalData,
  getLocalTaskCount,
  migrateLocalDataToCloud,
} from './lib/localMigration';
import { supabase } from './lib/supabase';
import type { ActiveTab, CreateTaskInput, Task } from './types/task';

const PUSH_PROMPT_DISMISSED_KEY = 'nhacne_push_prompt_dismissed_v1';
const ONBOARDING_DONE_KEY = 'nhacne_onboarding_done_v1';
const PENDING_JOIN_KEY = 'nhacne_pending_join_v1';

// Lưu mã mời từ URL ngay cả trước khi người dùng đăng nhập OAuth
try {
  const initialJoin = new URLSearchParams(window.location.search).get('join');
  if (initialJoin && initialJoin.trim()) {
    localStorage.setItem(PENDING_JOIN_KEY, initialJoin.trim());
  }
} catch {
  // ignore
}

function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_DONE_KEY) === 'true';
  } catch {
    return true;
  }
}

export function App() {
  const { theme, setTheme, accentTheme, setAccentTheme } = useTheme();
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !hasSeenOnboarding()
  );

  const finishOnboarding = useCallback(() => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(ONBOARDING_DONE_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const {
    user,
    authError,
    loading: authLoading,
    guestMode,
    isSupabaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    continueAsGuest,
    openLoginScreen,
  } = useAuth();

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (nextToast: Omit<ToastState, 'id'>, durationMs = 5000) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = String(Date.now());
      setToast({ ...nextToast, id });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  const notifyMessage = useCallback(
    (message: string) => showToast({ message }, 3500),
    [showToast]
  );

  const fallbackDisplayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Bạn';

  const googleAvatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  const [profileName, setProfileName] = useState<string>(fallbackDisplayName);
  const [profileTimezone, setProfileTimezone] = useState<string>('Asia/Ho_Chi_Minh');
  const [profileAvatar, setProfileAvatar] = useState<string | null>(googleAvatarUrl);

  useEffect(() => {
    setProfileName(fallbackDisplayName);
    setProfileAvatar(googleAvatarUrl);
    const client = supabase;
    if (!client || !user) return;
    let active = true;
    void client
      .from('profiles')
      .select('display_name, timezone, avatar_url')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return;
        if (data.display_name) setProfileName(data.display_name as string);
        if (data.timezone) setProfileTimezone(data.timezone as string);
        const savedAvatar = (data as { avatar_url?: string | null }).avatar_url;
        if (savedAvatar) {
          setProfileAvatar(savedAvatar);
        } else if (googleAvatarUrl) {
          // Tự động đồng bộ ảnh Gmail lên profiles để hiện trên Bảng xếp hạng
          setProfileAvatar(googleAvatarUrl);
          void client
            .from('profiles')
            .update({ avatar_url: googleAvatarUrl })
            .eq('id', user.id);
        }
      });
    return () => {
      active = false;
    };
  }, [user, fallbackDisplayName, googleAvatarUrl]);

  const handleUpdateProfile = useCallback(
    async (
      newDisplayName: string,
      newTimezone: string,
      newAvatarUrl?: string | null
    ) => {
      if (!supabase || !user) return;
      const resolvedAvatar =
        newAvatarUrl !== undefined ? newAvatarUrl : profileAvatar;
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: newDisplayName,
        timezone: newTimezone,
        avatar_url: resolvedAvatar,
      });
      if (error) {
        showToast({ message: 'Chưa lưu được hồ sơ, bạn thử lại nhé.' }, 3500);
        return;
      }
      // Cập nhật tên hiển thị đồng bộ ở Auth metadata & các nhóm chung đang tham gia
      void supabase.auth.updateUser({ data: { full_name: newDisplayName } });
      void supabase
        .from('shared_list_members')
        .update({ display_name: newDisplayName })
        .eq('user_id', user.id);

      setProfileName(newDisplayName);
      setProfileTimezone(newTimezone);
      setProfileAvatar(resolvedAvatar ?? null);
      showToast({ message: 'Đã cập nhật trang cá nhân! ✨' }, 3000);
    },
    [user, profileAvatar, showToast]
  );

  const userDisplayName = profileName;

  const {
    showLunar,
    setShowLunar,
    weeklyPlanReminder,
    setWeeklyPlanReminder,
  } = usePreferences(user?.id ?? null);

  const {
    repo,
    tasks,
    categories,
    reload,
    addTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    restoreTask,
    saveCategory,
    deleteCategory,
    clearAllData,
  } = useTasks(user?.id ?? null, notifyMessage);

  const shared = useSharedLists(user?.id ?? null, userDisplayName, notifyMessage);

  const {
    supported: pushSupported,
    iosNeedsInstall,
    subscribed: pushSubscribed,
    busy: pushBusy,
    testing: pushTesting,
    enablePush,
    togglePush,
    sendTestPush,
  } = usePushNotifications(user?.id ?? null, notifyMessage);

  const handleLockScreenDone = useCallback(
    (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      if (target && !target.done) {
        void toggleTaskDone(target);
        showToast({ message: `Đã hoàn thành "${target.title}" ✓` }, 3000);
      }
    },
    [tasks, toggleTaskDone, showToast]
  );

  const handleLockScreenSnooze = useCallback(
    (taskId: string, minutes: number) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const snoozed = new Date(Date.now() + minutes * 60_000);
      const nextTime = `${String(snoozed.getHours()).padStart(2, '0')}:${String(
        snoozed.getMinutes()
      ).padStart(2, '0')}`;
      const nextDate = `${snoozed.getFullYear()}-${String(
        snoozed.getMonth() + 1
      ).padStart(2, '0')}-${String(snoozed.getDate()).padStart(2, '0')}`;
      void updateTask(target.id, {
        date: nextDate,
        time: nextTime,
        remindOffsetMin: 0,
      });
      showToast({ message: `Đã hoãn "${target.title}" sang ${nextTime}` }, 3500);
    },
    [tasks, updateTask, showToast]
  );

  const {
    alarmEnabled,
    setAlarmEnabled,
    activeAlarm,
    dismissAlarm,
    triggerTestAlarm,
    triggerAlarmForTask,
  } = useAlarmScheduler(tasks, pushSubscribed, {
    onDoneTask: handleLockScreenDone,
    onSnoozeTask: handleLockScreenSnooze,
  });

  // Mở khoá audio ngay ở lần chạm đầu tiên để iOS/Chrome cho phép reo chuông khi tới giờ
  useEffect(() => {
    const onFirstTouch = () => {
      unlockAlarmAudio();
      window.removeEventListener('pointerdown', onFirstTouch);
      window.removeEventListener('keydown', onFirstTouch);
    };
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    window.addEventListener('keydown', onFirstTouch, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstTouch);
      window.removeEventListener('keydown', onFirstTouch);
    };
  }, []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedWeekDate, setSelectedWeekDate] = useState<string>(() =>
    getTodayDateString()
  );
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  // Gợi ý lần đầu bật thông báo khi người dùng đặt giờ nhắc
  const [showPushPrompt, setShowPushPrompt] = useState(false);

  const maybePromptPushPermission = useCallback(() => {
    if (!user || pushSubscribed || !pushSupported) return;
    try {
      if (localStorage.getItem(PUSH_PROMPT_DISMISSED_KEY) === 'true') return;
    } catch {
      // ignore
    }
    setShowPushPrompt(true);
  }, [user, pushSubscribed, pushSupported]);

  const dismissPushPrompt = useCallback(() => {
    setShowPushPrompt(false);
    try {
      localStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  // Xử lý link mời danh sách chung: /?join=INVITE_CODE (giữ lại được qua cả luồng đăng nhập Google)
  const handledJoinRef = useRef(false);
  useEffect(() => {
    if (!user || handledJoinRef.current) return;
    const params = new URLSearchParams(window.location.search);
    let joinCode = params.get('join');
    if (!joinCode) {
      try {
        joinCode = localStorage.getItem(PENDING_JOIN_KEY);
      } catch {
        joinCode = null;
      }
    }
    if (joinCode) {
      handledJoinRef.current = true;
      try {
        localStorage.removeItem(PENDING_JOIN_KEY);
      } catch {
        // ignore
      }
      setActiveTab('shared');
      void shared.joinByCode(joinCode);
      if (params.has('join')) {
        window.history.replaceState({}, '', '/');
      }
    }
  }, [user, shared]);

  // Xử lý mở từ thông báo đẩy: /?date=YYYY-MM-DD, /?weeklyPlan=1 hoặc /?action=done|snooze&taskId=...
  const handledUrlActionRef = useRef(false);
  useEffect(() => {
    if (handledUrlActionRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get('date');
    const actionParam = params.get('action');
    const alarmParam = params.get('alarm');
    const taskIdParam = params.get('taskId');
    const weeklyPlanParam = params.get('weeklyPlan');

    if (weeklyPlanParam === '1') {
      handledUrlActionRef.current = true;
      setActiveTab('week');
      showToast(
        { message: 'Lên kế hoạch tuần mới và dời việc còn dở sang tuần sau nhé 📅' },
        5000
      );
      window.history.replaceState({}, '', '/');
      return;
    }

    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const today = getTodayDateString();
      if (dateParam === today) {
        setActiveTab('today');
      } else {
        setSelectedWeekDate(dateParam);
        setActiveTab('week');
      }
    }

    if (alarmParam === '1' && taskIdParam) {
      const target = tasks.find((t) => t.id === taskIdParam);
      if (!target) return;
      handledUrlActionRef.current = true;
      if (alarmEnabled && !target.done) {
        triggerAlarmForTask(target);
      }
      window.history.replaceState({}, '', '/');
      return;
    }

    if (actionParam && taskIdParam) {
      const target = tasks.find((t) => t.id === taskIdParam);
      if (!target) return;
      handledUrlActionRef.current = true;

      if (actionParam === 'done' && !target.done) {
        void toggleTaskDone(target);
        showToast({ message: `Đã xong: ${target.title}` }, 3500);
      } else if (actionParam === 'snooze') {
        const snoozeDate = new Date(Date.now() + 10 * 60 * 1000);
        const hh = String(snoozeDate.getHours()).padStart(2, '0');
        const mm = String(snoozeDate.getMinutes()).padStart(2, '0');
        void updateTask(target.id, {
          date: getTodayDateString(snoozeDate),
          time: `${hh}:${mm}`,
          remindOffsetMin: 0,
        });
        showToast({ message: `Đã hoãn nhắc "${target.title}" thêm 10 phút` }, 3500);
      }

      window.history.replaceState({}, '', '/');
    } else if (dateParam) {
      handledUrlActionRef.current = true;
      window.history.replaceState({}, '', '/');
    }
  }, [tasks, toggleTaskDone, updateTask, showToast, alarmEnabled, triggerAlarmForTask]);

  // Kiểm tra dữ liệu localStorage từ Giai đoạn 1 khi người dùng vừa đăng nhập Supabase
  const [localMigrationCount, setLocalMigrationCount] = useState(0);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    if (!user) {
      setLocalMigrationCount(0);
      return;
    }
    let active = true;
    void getLocalTaskCount().then((count) => {
      if (active && count > 0) {
        setLocalMigrationCount(count);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleConfirmMigration = async () => {
    setMigrating(true);
    try {
      const migrated = await migrateLocalDataToCloud(repo);
      setLocalMigrationCount(0);
      await reload();
      showToast({ message: `Đã chuyển ${migrated} công việc lên tài khoản!` }, 4000);
    } catch {
      showToast({ message: 'Có lỗi khi chuyển dữ liệu, bạn thử lại nhé.' }, 4000);
    } finally {
      setMigrating(false);
    }
  };

  const handleDismissMigration = async () => {
    await discardLocalData();
    setLocalMigrationCount(0);
  };

  const handleDeleteWithUndo = useCallback(
    (task: Task) => {
      void deleteTask(task.id);
      showToast(
        {
          message: 'Đã xoá',
          actionLabel: 'Hoàn tác',
          onAction: () => {
            void restoreTask(task);
            setToast(null);
            if (toastTimerRef.current !== null) {
              window.clearTimeout(toastTimerRef.current);
              toastTimerRef.current = null;
            }
          },
        },
        5000
      );
    },
    [deleteTask, restoreTask, showToast]
  );

  const handleQuickAdd = useCallback(
    async (input: CreateTaskInput, parsedDateLabel: string | null) => {
      await addTask(input);
      if (input.time && input.remindOffsetMin !== null) {
        maybePromptPushPermission();
      }
      if (parsedDateLabel) {
        showToast({ message: `Đã thêm vào ${parsedDateLabel}` }, 3000);
      }
    },
    [addTask, maybePromptPushPermission, showToast]
  );

  const handleRolloverPending = useCallback(
    async (pendingTasks: Task[], nextMondayStr: string) => {
      for (const task of pendingTasks) {
        await updateTask(task.id, { date: nextMondayStr });
      }
      setSelectedWeekDate(nextMondayStr);
      showToast(
        { message: `Đã dời ${pendingTasks.length} việc còn dở sang Thứ Hai tuần sau!` },
        4000
      );
    },
    [updateTask, showToast]
  );

  // Dữ liệu cho thẻ tổng kết tuần
  const weeklySummaryData = useMemo(() => {
    const days = getWeekDays(selectedWeekDate);
    const dateSet = new Set(days.map((d) => d.dateStr));
    const weekTasks = tasks.filter((t) => dateSet.has(t.date));
    const doneTasks = weekTasks.filter((t) => t.done);
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const countByCat = new Map<string, { name: string; color: string; count: number }>();

    for (const t of doneTasks) {
      const cat = catMap.get(t.categoryId);
      const name = cat?.name ?? 'Khác';
      const color = cat?.color ?? '#8A8798';
      const entry = countByCat.get(name) ?? { name, color, count: 0 };
      entry.count += 1;
      countByCat.set(name, entry);
    }

    return {
      weekRangeLabel: formatWeekRangeLabel(selectedWeekDate),
      doneCount: doneTasks.length,
      totalCount: weekTasks.length,
      streak: calculateStreak(tasks, getTodayDateString()),
      categoryBreakdown: Array.from(countByCat.values()).sort(
        (a, b) => b.count - a.count
      ),
    };
  }, [tasks, categories, selectedWeekDate]);

  if (showOnboarding) {
    return <OnboardingScreen onFinish={finishOnboarding} />;
  }

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-[#F6F5FB] dark:bg-[#121119] flex items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#5B4FE0]/25 border-t-[#5B4FE0]" />
      </div>
    );
  }

  if (isSupabaseConfigured && !user && !guestMode) {
    return (
      <LoginScreen
        onGoogleLogin={signInWithGoogle}
        onEmailLogin={signInWithEmail}
        onContinueAsGuest={continueAsGuest}
        initialError={authError}
      />
    );
  }

  const defaultDateForQuickAdd =
    activeTab === 'week' ? selectedWeekDate : getTodayDateString();
  const defaultCategoryId =
    categories.find((c) => c.name.toLowerCase() === 'khác')?.id ??
    categories[0]?.id ??
    '';
  const showQuickAddBar = activeTab === 'today' || activeTab === 'week';

  return (
    <div className="min-h-dvh bg-[#F6F5FB] dark:bg-[#121119] safe-top">
      <main
        className={`mx-auto max-w-[430px] px-5 ${
          showQuickAddBar
            ? 'pb-[calc(156px+env(safe-area-inset-bottom,0px))]'
            : 'pb-[calc(86px+env(safe-area-inset-bottom,0px))]'
        }`}
      >
        {showQuickAddBar && (
          <PushPromptBanner
            visible={showPushPrompt && !pushSubscribed}
            iosNeedsInstall={iosNeedsInstall}
            busy={pushBusy}
            onEnable={async () => {
              const ok = await enablePush();
              if (ok) setShowPushPrompt(false);
            }}
            onDismiss={dismissPushPrompt}
          />
        )}

        {activeTab === 'today' && (
          <TodayView
            tasks={tasks}
            categories={categories}
            sharedEvents={shared.lists}
            showLunar={showLunar}
            onToggleDone={(task) => void toggleTaskDone(task)}
            onEdit={setEditingTask}
            onDelete={handleDeleteWithUndo}
            onOpenSharedList={(listId) => {
              shared.setSelectedListId(listId);
              setActiveTab('shared');
            }}
          />
        )}

        {activeTab === 'week' && (
          <WeekView
            selectedDate={selectedWeekDate}
            onSelectDate={setSelectedWeekDate}
            tasks={tasks}
            categories={categories}
            sharedEvents={shared.lists}
            showLunar={showLunar}
            onToggleDone={(task) => void toggleTaskDone(task)}
            onEdit={setEditingTask}
            onDelete={handleDeleteWithUndo}
            onOpenSummary={() => setShowSummaryModal(true)}
            onRolloverPending={handleRolloverPending}
            onOpenSharedList={(listId) => {
              shared.setSelectedListId(listId);
              setActiveTab('shared');
            }}
            onQuickCreateAt={async (title, date, time) => {
              await addTask({
                title,
                note: '',
                date,
                time,
                remindOffsetMin: 15,
                repeat: 'none',
                categoryId: defaultCategoryId,
              });
              maybePromptPushPermission();
              showToast({ message: `Đã thêm "${title}" lúc ${time}` }, 3000);
            }}
          />
        )}

        {activeTab === 'shared' && (
          <SharedListsView
            isLoggedIn={Boolean(user)}
            userId={user?.id ?? null}
            lists={shared.lists}
            selectedListId={shared.selectedListId}
            items={shared.items}
            members={shared.members}
            memberCount={shared.memberCount}
            onSelectList={shared.setSelectedListId}
            onCreateList={shared.createList}
            onUpdateListSettings={shared.updateListSettings}
            onJoinByCode={shared.joinByCode}
            onAddItem={shared.addItem}
            onToggleItem={shared.toggleItem}
            onDeleteItem={shared.deleteItem}
            onDeleteOrLeaveList={shared.deleteOrLeaveList}
            onCopyInvite={(link) => {
              void navigator.clipboard?.writeText(link);
              showToast({ message: 'Đã sao chép link mời gửi bạn bè!' }, 3500);
            }}
            onOpenLogin={openLoginScreen}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            userId={user?.id ?? null}
            displayName={userDisplayName}
            avatarUrl={profileAvatar}
            tasks={tasks}
            onOpenLogin={openLoginScreen}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={user}
            profileName={profileName}
            profileTimezone={profileTimezone}
            profileAvatar={profileAvatar}
            googleAvatarUrl={googleAvatarUrl}
            onUpdateProfile={handleUpdateProfile}
            isSupabaseConfigured={isSupabaseConfigured}
            onSignOut={signOut}
            onOpenLogin={openLoginScreen}
            pushSupported={pushSupported}
            iosNeedsInstall={iosNeedsInstall}
            pushSubscribed={pushSubscribed}
            pushBusy={pushBusy}
            pushTesting={pushTesting}
            onTogglePush={togglePush}
            onSendTestPush={sendTestPush}
            alarmEnabled={alarmEnabled}
            onToggleAlarm={setAlarmEnabled}
            onTestAlarm={triggerTestAlarm}
            theme={theme}
            onChangeTheme={setTheme}
            accentTheme={accentTheme}
            onChangeAccentTheme={setAccentTheme}
            showLunar={showLunar}
            onToggleLunar={setShowLunar}
            weeklyPlanReminder={weeklyPlanReminder}
            onToggleWeeklyPlan={(next) => void setWeeklyPlanReminder(next)}
            categories={categories}
            onSaveCategory={saveCategory}
            onDeleteCategory={deleteCategory}
            onClearAll={async () => {
              await clearAllData();
              showToast({ message: 'Đã xoá toàn bộ công việc' }, 3000);
            }}
            onShowInfo={(msg) => showToast({ message: msg }, 3000)}
            onReplayOnboarding={() => setShowOnboarding(true)}
          />
        )}
      </main>

      {showQuickAddBar && (
        <QuickAddBar
          defaultDate={defaultDateForQuickAdd}
          defaultCategoryId={defaultCategoryId}
          onAdd={handleQuickAdd}
        />
      )}

      <UndoToast toast={toast} hasQuickAddBar={showQuickAddBar} />

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <TaskEditSheet
        task={editingTask}
        categories={categories}
        onClose={() => setEditingTask(null)}
        onSave={async (id, patch) => {
          await updateTask(id, patch);
          if (patch.time && patch.remindOffsetMin !== null) {
            maybePromptPushPermission();
          }
        }}
        onDelete={handleDeleteWithUndo}
      />

      <WeeklySummaryModal
        open={showSummaryModal}
        weekRangeLabel={weeklySummaryData.weekRangeLabel}
        doneCount={weeklySummaryData.doneCount}
        totalCount={weeklySummaryData.totalCount}
        streak={weeklySummaryData.streak}
        categoryBreakdown={weeklySummaryData.categoryBreakdown}
        onClose={() => setShowSummaryModal(false)}
        onNotify={notifyMessage}
      />

      <LocalMigrationModal
        open={localMigrationCount > 0}
        localCount={localMigrationCount}
        migrating={migrating}
        onConfirm={() => void handleConfirmMigration()}
        onDismiss={() => void handleDismissMigration()}
      />

      <AlarmOverlay
        alarm={activeAlarm}
        categories={categories}
        onDismiss={dismissAlarm}
        onSnooze={(task, minutes) => {
          dismissAlarm();
          if (!task) {
            showToast({ message: `Đã hoãn báo thức thử thêm ${minutes} phút` }, 3000);
            return;
          }
          const snoozeDate = new Date(Date.now() + minutes * 60 * 1000);
          const hh = String(snoozeDate.getHours()).padStart(2, '0');
          const mm = String(snoozeDate.getMinutes()).padStart(2, '0');
          void updateTask(task.id, {
            date: getTodayDateString(snoozeDate),
            time: `${hh}:${mm}`,
            remindOffsetMin: 0,
          });
          showToast(
            { message: `Đã hoãn báo thức "${task.title}" thêm ${minutes} phút` },
            3500
          );
        }}
        onComplete={(task) => {
          dismissAlarm();
          if (task && !task.done) {
            void toggleTaskDone(task);
            showToast({ message: `Đã hoàn thành: ${task.title}` }, 3000);
          }
        }}
      />
    </div>
  );
}

export default App;
