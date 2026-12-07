import { useRef, useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import { GlobalContext } from "../../../../../../context/GlobalContext.jsx";
import CustomModal from "../../../../../../components/ui/customModal/CustomModal.jsx";
import CommentsList from "../../../../../comments/CommentsList.jsx";

function CommentModal({
  shown,
  hide,
  setAnswer,
  answerId,
  researchOutputId,
  planId,
  questionId,
  commentable,
}) {
  const { t } = useTranslation();
  const [commentsNumber, setCommentsNumber] = useState(0);
  const modalRef = useRef(null);
  const { userId } = useContext(GlobalContext);

  return (
    <CustomModal show={shown} ref={modalRef}>
      <CustomModal.Header
        closeButton
        expandButton
        ref={modalRef}
        onClose={() => {
          hide();
        }}
      >
        <CustomModal.Title
          id={`#notes-title-${questionId}-research-output-${researchOutputId}`}
        >
          {t("comments")} ({commentsNumber})
        </CustomModal.Title>
      </CustomModal.Header>
      <CustomModal.Body style={{ borderRadius: "0 0 10px 10px" }}>
        <CommentsList
          answerId={answerId}
          researchOutputId={researchOutputId}
          planId={planId}
          questionId={questionId}
          userId={userId}
          commentable={commentable}
          inModal={true}
          setAnswer={setAnswer}
          setCommentsNumber={setCommentsNumber}
          shown={shown}
        />
      </CustomModal.Body>
    </CustomModal>
  );
}

export default CommentModal;
