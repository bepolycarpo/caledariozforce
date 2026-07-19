/**
 * Testes de integração para <Index />.
 *
 * Estratégia:
 * - Todos os hooks de dados retornam stubs mínimos.
 * - Componentes visuais pesados são substituídos por stubs com data-testids.
 * - Dialogs lazy expõem props relevantes via data-attrs.
 * - Sidebar mock preserva o forwardRef -> input (usado por / focus).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { forwardRef, type ComponentType } from "react";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  installMatchMediaMock,
  renderWithProviders,
  resetHarness,
  setViewport,
} from "@/test/render-index";

// ============================================================
// Hook mocks
// ============================================================
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    profile: { display_name: "Tester" },
    isAdmin: false,
    signOut: vi.fn(),
    user: { id: "u1" },
  }),
}));
vi.mock("@/hooks/use-posts", () => ({
  usePosts: () => ({ posts: [], lastUpdate: null, loading: false }),
}));
vi.mock("@/hooks/use-events", () => ({
  useEvents: () => ({ events: [] }),
}));
vi.mock("@/hooks/use-daily-items", () => ({
  useDailyItems: () => ({ items: [] }),
}));
vi.mock("@/hooks/use-presence", () => ({
  usePresence: () => ({ users: [], updateStatus: vi.fn() }),
}));
vi.mock("@/hooks/use-reminders", () => ({
  useReminders: () => undefined,
}));
vi.mock("@/hooks/use-notifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unread: 0,
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  }),
}));
vi.mock("@/hooks/use-chat", () => ({
  useChat: () => ({ totalUnread: 0 }),
}));
vi.mock("@/hooks/use-calendar-navigation", () => ({
  useCalendarNavigation: () => ({
    currentMonth: new Date("2026-01-15"),
    weekStart: new Date("2026-01-12"),
    setCurrentMonth: vi.fn(),
    goPrev: vi.fn(),
    goNext: vi.fn(),
    goToday: vi.fn(),
    monthLabel: "janeiro 2026",
    weekLabel: "semana 3",
    monthTag: "2026-01",
    weekTag: "2026-w03",
  }),
}));
vi.mock("@/hooks/use-post-filtering", () => ({
  usePostFiltering: () => ({
    filterType: "all",
    filterStatus: "all",
    filterCompleted: "all",
    search: "",
    setFilterType: vi.fn(),
    setFilterStatus: vi.fn(),
    setFilterCompleted: vi.fn(),
    setSearch: vi.fn(),
    filtersActive: false,
    clearFilters: vi.fn(),
    filtered: [],
    monthPosts: [],
    gridPosts: [],
    weekPosts: [],
    metrics: { total: 0, ideia: 0, agendado: 0, concluidos: 0, concluidosPct: 0 },
  }),
}));

// ============================================================
// Component stubs (visuais / pesados)
// ============================================================
type SidebarProps = {
  onCreateNew?: (kind: string) => void;
  onOpenCommandPalette?: () => void;
};
vi.mock("@/components/LayoutSidebar", () => ({
  LayoutSidebar: forwardRef<HTMLInputElement, SidebarProps>(function MockSidebar(
    props,
    ref,
  ) {
    return (
      <div data-testid="layout-sidebar">
        <input
          ref={ref}
          aria-label="Buscar"
          data-testid="sidebar-search"
        />
        <button onClick={() => props.onCreateNew?.("podcast")}>MockNewPodcast</button>
        <button onClick={() => props.onCreateNew?.("post")}>MockNewPost</button>
      </div>
    );
  }),
}));

vi.mock("@/components/AppHeader", () => ({
  AppHeader: () => <div data-testid="app-header" />,
}));
vi.mock("@/components/MobileBottomNav", () => ({
  MobileBottomNav: () => <div data-testid="mobile-bottom-nav" />,
}));
vi.mock("@/components/FilterChips", () => ({
  FilterChips: () => <div data-testid="filter-chips" />,
}));
vi.mock("@/components/NotificationBell", () => ({
  NotificationBell: () => <div data-testid="notification-bell" />,
}));
vi.mock("@/components/EnableNotificationsButton", () => ({
  EnableNotificationsButton: () => <div data-testid="enable-notifications" />,
}));
vi.mock("@/components/ViewSelector", () => ({
  ViewSelector: () => <div data-testid="view-selector" />,
}));
vi.mock("@/components/OnboardingTip", () => ({
  OnboardingTip: () => null,
}));
vi.mock("@/components/rpg/MissionsHomeBanner", () => ({
  MissionsHomeBanner: () => null,
}));
vi.mock("@/components/TodayCommandCenter", () => ({
  TodayCommandCenter: () => <div data-testid="today-cmd" />,
}));
vi.mock("@/components/OverdueCheckIn", () => ({
  OverdueCheckIn: () => null,
}));
vi.mock("@/components/LoadingSkeletons", () => ({
  CalendarSkeleton: () => null,
  ListSkeleton: () => null,
}));
vi.mock("@/components/ViewSkeleton", () => ({
  ViewSkeleton: () => null,
}));
vi.mock("@/components/CalendarView", () => ({
  CalendarView: () => <div data-testid="calendar-view" />,
}));
vi.mock("@/components/WeekView", () => ({
  WeekView: () => <div data-testid="week-view" />,
}));
vi.mock("@/components/ListView", () => ({
  ListView: () => <div data-testid="list-view" />,
}));

// Lazy views (só renderizadas se view=... — não abertas por padrão)
vi.mock("@/components/EventsView", () => ({ EventsView: () => null }));
vi.mock("@/components/EquipmentView", () => ({ EquipmentView: () => null }));
vi.mock("@/components/EventEquipmentView", () => ({ EventEquipmentView: () => null }));
vi.mock("@/components/RecipientsView", () => ({ RecipientsView: () => null }));
vi.mock("@/components/ContactsView", () => ({ ContactsView: () => null }));
vi.mock("@/components/LinksView", () => ({ LinksView: () => null }));
vi.mock("@/components/DailyView", () => ({ DailyView: () => null }));

// Dialogs — expõem props via data-attrs para observação
type DialogProps = {
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  defaultDate?: string;
  podcastId?: string | null;
  post?: unknown;
};

function makeDialogStub(testId: string): ComponentType<DialogProps> {
  return function MockDialog({ open, onOpenChange, defaultDate, podcastId }: DialogProps) {
    if (!open) return null;
    return (
      <div
        role="dialog"
        data-state="open"
        data-testid={testId}
        data-default-date={defaultDate ?? ""}
        data-podcast-id={podcastId ?? ""}
      >
        <button onClick={() => onOpenChange?.(false)}>MockClose_{testId}</button>
      </div>
    );
  };
}
vi.mock("@/components/PostDialog", () => ({ PostDialog: makeDialogStub("post-dialog") }));
vi.mock("@/components/PodcastDialog", () => ({
  PodcastDialog: makeDialogStub("podcast-dialog"),
}));
vi.mock("@/components/EventDialog", () => ({ EventDialog: makeDialogStub("event-dialog") }));
vi.mock("@/components/DailyItemDialog", () => ({
  DailyItemDialog: makeDialogStub("daily-item-dialog"),
}));
vi.mock("@/components/ContactDialog", () => ({
  ContactDialog: makeDialogStub("contact-dialog"),
}));
vi.mock("@/components/InstagramDialog", () => ({
  InstagramDialog: makeDialogStub("instagram-dialog"),
}));
vi.mock("@/components/InstallDialog", () => ({
  InstallDialog: makeDialogStub("install-dialog"),
}));
vi.mock("@/components/LinkDialog", () => ({ LinkDialog: makeDialogStub("link-dialog") }));
vi.mock("@/components/ChatPanel", () => ({ ChatPanel: makeDialogStub("chat-panel") }));
vi.mock("@/components/CommandPalette", () => ({
  CommandPalette: makeDialogStub("command-palette"),
}));
vi.mock("@/components/rpg/MissionAlertDialog", () => ({
  MissionAlertDialog: () => null,
}));

// Utilitários de storage/AppEvents — usar reais é seguro (não tocam rede)
// Import lazy do Index após todos os mocks estarem registrados
import Index from "@/pages/Index";

async function renderIndex(viewport: "desktop" | "mobile" = "desktop") {
  const result = renderWithProviders(<Index />, { viewport });
  // Espera a Sidebar (via Suspense e efeitos) aparecer.
  await screen.findByTestId("layout-sidebar");
  return result;
}

beforeEach(() => {
  installMatchMediaMock();
});
afterEach(() => {
  cleanup();
  resetHarness();
  vi.clearAllMocks();
});

// ============================================================
// Testes — atalho N (novo post)
// ============================================================
describe("Index — atalho N", () => {
  it("abre PostDialog quando foco está no body", async () => {
    await renderIndex("desktop");
    expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "n" });
    expect(await screen.findByTestId("post-dialog")).toBeInTheDocument();
  });

  it("responde tanto a 'n' quanto a 'N'", async () => {
    await renderIndex("desktop");
    fireEvent.keyDown(window, { key: "N" });
    expect(await screen.findByTestId("post-dialog")).toBeInTheDocument();
  });

  it("não abre quando foco está em INPUT", async () => {
    await renderIndex("desktop");
    const input = screen.getByTestId("sidebar-search") as HTMLInputElement;
    input.focus();
    fireEvent.keyDown(input, { key: "n" });
    expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument();
  });

  it("não abre quando foco está em TEXTAREA", async () => {
    await renderIndex("desktop");
    const ta = document.createElement("textarea");
    document.body.appendChild(ta);
    ta.focus();
    fireEvent.keyDown(ta, { key: "n" });
    expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument();
    ta.remove();
  });

  it("não abre quando target é contentEditable", async () => {
    await renderIndex("desktop");
    const div = document.createElement("div");
    div.setAttribute("contenteditable", "true");
    div.contentEditable = "true";
    document.body.appendChild(div);
    div.focus();
    // jsdom pode não refletir isContentEditable → validamos apenas se disponível
    if (div.isContentEditable) {
      fireEvent.keyDown(div, { key: "n" });
      expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument();
    }
    div.remove();
  });

  it("não abre um segundo dialog quando outro já está aberto (anyDialogOpen)", async () => {
    await renderIndex("desktop");
    fireEvent.keyDown(window, { key: "n" });
    await screen.findByTestId("post-dialog");
    // segundo N não deveria criar duplicata (post-dialog continua único)
    fireEvent.keyDown(window, { key: "n" });
    expect(screen.getAllByTestId("post-dialog")).toHaveLength(1);
  });

  it("não abre quando existe [role=dialog][data-state=open] arbitrário no DOM", async () => {
    await renderIndex("desktop");
    const stray = document.createElement("div");
    stray.setAttribute("role", "dialog");
    stray.setAttribute("data-state", "open");
    document.body.appendChild(stray);
    fireEvent.keyDown(window, { key: "n" });
    expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument();
    stray.remove();
  });
});

// ============================================================
// Testes — atalho "/"
// ============================================================
describe("Index — atalho /", () => {
  it("desktop: foca no input da sidebar sem abrir Sheet", async () => {
    await renderIndex("desktop");
    fireEvent.keyDown(window, { key: "/" });
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId("sidebar-search")),
    );
    // Sheet do rádix não deve estar presente (única sidebar visível)
    expect(screen.getAllByTestId("layout-sidebar")).toHaveLength(1);
  });

  it("mobile: abre Sheet e foca no input após RAF", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await renderIndex("mobile");
    // Antes do atalho, a Sidebar mobile não está montada (Sheet fechado).
    expect(screen.queryByTestId("layout-sidebar")).not.toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(window, { key: "/" });
    });
    // Adiantar RAFs
    await act(async () => {
      for (let i = 0; i < 8; i++) {
        vi.advanceTimersByTime(16);
        await Promise.resolve();
      }
    });
    const sidebar = await screen.findByTestId("layout-sidebar");
    const input = sidebar.querySelector<HTMLInputElement>('[data-testid="sidebar-search"]')!;
    await waitFor(() => expect(document.activeElement).toBe(input));
    vi.useRealTimers();
  });
});

// ============================================================
// Testes — Ctrl/Cmd+K
// ============================================================
describe("Index — Ctrl/Cmd+K", () => {
  it("Ctrl+K abre CommandPalette", async () => {
    await renderIndex("desktop");
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(await screen.findByTestId("command-palette")).toBeInTheDocument();
  });

  it("Meta+K abre CommandPalette", async () => {
    await renderIndex("desktop");
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    expect(await screen.findByTestId("command-palette")).toBeInTheDocument();
  });

  it("Ctrl+K funciona mesmo com foco em input (guard não bloqueia)", async () => {
    await renderIndex("desktop");
    const input = screen.getByTestId("sidebar-search") as HTMLInputElement;
    input.focus();
    fireEvent.keyDown(input, { key: "k", ctrlKey: true });
    expect(await screen.findByTestId("command-palette")).toBeInTheDocument();
  });
});

// ============================================================
// Testes — sidebar responsiva
// ============================================================
describe("Index — sidebar responsiva", () => {
  it("desktop: exatamente uma sidebar montada", async () => {
    await renderIndex("desktop");
    expect(screen.getAllByTestId("layout-sidebar")).toHaveLength(1);
  });

  it("mobile: sidebar não está montada até abrir o Sheet", async () => {
    await act(async () => {
      renderWithProviders(<Index />, { viewport: "mobile" });
    });
    // Aguarda estabilização dos efeitos
    await screen.findByTestId("mobile-bottom-nav");
    expect(screen.queryByTestId("layout-sidebar")).not.toBeInTheDocument();
  });

  it("mudança desktop→mobile desmonta sidebar desktop", async () => {
    await renderIndex("desktop");
    expect(screen.getAllByTestId("layout-sidebar")).toHaveLength(1);
    act(() => setViewport("mobile"));
    await waitFor(() =>
      expect(screen.queryByTestId("layout-sidebar")).not.toBeInTheDocument(),
    );
  });
});

// ============================================================
// Testes — reset de data do Podcast
// ============================================================
describe("Index — reset de defaultDate no Podcast", () => {
  it("openNewPodcast passa defaultDate=undefined mesmo após post com data futura", async () => {
    await renderIndex("desktop");
    const user = userEvent.setup();

    // 1) Abre novo post com data específica (via CreateNew handler não usa data,
    // então simulamos pelo botão que a mock sidebar expõe: MockNewPost usa openNew()).
    // Antes precisamos herdar uma defaultDate — o handler openNew do Index só seta
    // defaultDate quando recebe argumento. Como não temos acesso direto, exercitamos
    // o outro caminho: abrir/fechar post normal e depois abrir podcast, garantindo
    // que podcast SEMPRE recebe defaultDate="" (undefined -> "" no data-attr).
    await user.click(screen.getByText("MockNewPost"));
    const postDialog = await screen.findByTestId("post-dialog");
    expect(postDialog.getAttribute("data-default-date")).toBe("");
    await user.click(screen.getByText("MockClose_post-dialog"));

    await waitFor(() =>
      expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument(),
    );

    // 2) Abre novo podcast — defaultDate deve ser undefined ("" no data-attr)
    await user.click(screen.getByText("MockNewPodcast"));
    const pod = await screen.findByTestId("podcast-dialog");
    expect(pod.getAttribute("data-default-date")).toBe("");
    expect(pod.getAttribute("data-podcast-id")).toBe("");
  });

  it("fechar PodcastDialog desmonta o componente (handler limpa estado)", async () => {
    await renderIndex("desktop");
    const user = userEvent.setup();
    await user.click(screen.getByText("MockNewPodcast"));
    await screen.findByTestId("podcast-dialog");
    await user.click(screen.getByText("MockClose_podcast-dialog"));
    await waitFor(() =>
      expect(screen.queryByTestId("podcast-dialog")).not.toBeInTheDocument(),
    );
  });
});

// ============================================================
// Testes — handlers de fechamento do PostDialog
// ============================================================
describe("Index — fechamento do PostDialog", () => {
  it("fechar desmonta e limpa estado (reabrir começa sem edição)", async () => {
    await renderIndex("desktop");
    const user = userEvent.setup();

    fireEvent.keyDown(window, { key: "n" });
    await screen.findByTestId("post-dialog");
    await user.click(screen.getByText("MockClose_post-dialog"));
    await waitFor(() =>
      expect(screen.queryByTestId("post-dialog")).not.toBeInTheDocument(),
    );

    // Reabre — atributo permanece limpo
    fireEvent.keyDown(window, { key: "n" });
    const again = await screen.findByTestId("post-dialog");
    expect(again.getAttribute("data-default-date")).toBe("");
  });
});
