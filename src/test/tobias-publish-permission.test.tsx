import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TobiasReelQueue } from "@/components/TobiasReelQueue";
import type { Post } from "@/lib/posts";

const h = vi.hoisted(() => ({ rpc: vi.fn(), upload: vi.fn(), isMaster: false, canPublish: false }));
vi.mock("@/hooks/use-auth", () => {
  const user = { id: "u1" }, profile = { approved: true };
  return { useAuth: () => ({ user, profile, isMaster: h.isMaster }) };
});
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: h.rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
    storage: { from: () => ({ upload: h.upload }) },
  },
}));

const post = {
  id: "p1", title: "Reel", type: "Reels", status: "programado", date: "2099-01-01", time: "10:00", caption: "Legenda final",
  platforms: ["Instagram"], is_blocked: false, updated_at: "2026-12-29T00:00:00Z",
} as unknown as Post;

describe("permissão Autorizar Publicações no Reel", () => {
  beforeEach(() => {
    h.isMaster = false; h.canPublish = false;
    h.upload.mockReset().mockResolvedValue({ error: null });
    h.rpc.mockReset().mockImplementation(async (name: string) => ({
      error: null,
      data: name === "tobias_publish_access" ? { can_publish: h.canPublish, enabled: h.canPublish }
        : name === "tobias_connection_status" ? { configured: true, enabled: true, last_seen_at: null }
        : { id: "q", revision: "r", state: "approved", scheduled_at: "2099-01-01T13:00:00Z", error_code: null, permalink: null },
    }));
    URL.createObjectURL = vi.fn(() => "blob:x"); URL.revokeObjectURL = vi.fn();
  });

  it("não mostra a ação para quem não tem a permissão", async () => {
    const { container } = render(<TobiasReelQueue post={post} changed={false} />);
    await waitFor(() => expect(h.rpc).toHaveBeenCalledWith("tobias_publish_access"));
    expect(container.textContent).toBe("");
  });

  it("admin/master mantém o controle da conexão", async () => {
    h.isMaster = true;
    render(<TobiasReelQueue post={post} changed={false} />);
    expect(await screen.findByRole("button", { name: "Agendar publicação do Reel" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Conexão Muse" })).toBeTruthy();
  });

  it("autorizado agenda em uma única ação, só com arquivos e confirmação, sem ver a conexão", async () => {
    h.canPublish = true;
    const near = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    render(<TobiasReelQueue post={{ ...post, date: near }} changed={false} />);
    const button = await screen.findByRole("button", { name: "Agendar publicação do Reel" }) as HTMLButtonElement;
    expect(screen.queryByRole("button", { name: "Conexão Muse" })).toBeNull();
    const file = (name: string, type: string) => Object.assign(new File(["x"], name, { type }), { arrayBuffer: async () => new ArrayBuffer(1) });
    fireEvent.change(screen.getByLabelText(/Vídeo final/), { target: { files: [file("v.mp4", "video/mp4")] } });
    fireEvent.change(screen.getByLabelText(/Capa final/), { target: { files: [file("c.jpg", "image/jpeg")] } });
    expect(button.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    await waitFor(() => expect(button.disabled).toBe(false));
    fireEvent.click(button);
    await waitFor(() => expect(h.rpc).toHaveBeenCalledWith("tobias_schedule_reel", expect.objectContaining({
      _post_id: "p1", _caption: "Legenda final", _not_published_elsewhere: true,
    })));
    expect(h.rpc.mock.calls.filter(([name]) => name === "tobias_schedule_reel")).toHaveLength(1);
  });
});
