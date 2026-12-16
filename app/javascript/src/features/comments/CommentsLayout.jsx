import SectionsProvider from "../context/SectionsContext.jsx";
import Forms from "../context/FormsContext.jsx";
import CommentsList from "./CommentsList.jsx";

function CommentsLayout({
  answerId,
  researchOutputId,
  planId,
  questionId,
  userId,
  commentable,
}) {
  /**
   * RENDERING
   */

  return (
    <SectionsProvider>
      <Forms>
        <CommentsList
          answerId={answerId}
          researchOutputId={researchOutputId}
          planId={planId}
          questionId={questionId}
          userId={userId}
          commentable={commentable}
          shown={true}
        />
      </Forms>
    </SectionsProvider>
  );
}

export default CommentsLayout;
