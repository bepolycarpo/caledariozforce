import { memo } from "react";
import { PostHistory } from "../PostHistory";

interface Props {
  postId: string;
}

/**
 * Wrapper visual da aba de histórico. A query e permissões continuam dentro de
 * `PostHistory` (hook próprio). Este componente existe apenas para memoizar e
 * isolar re-renders do restante do PostDialog quando o `postId` não muda.
 */
function PostHistorySectionBase({ postId }: Props) {
  return <PostHistory postId={postId} />;
}

export const PostHistorySection = memo(PostHistorySectionBase);
