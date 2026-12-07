import { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import toast from "react-hot-toast";
import { Trans, useTranslation } from "react-i18next";
import { Alert, Button, Card, Placeholder, Spinner } from "react-bootstrap";

import ImportAnswerPlaceholder from "../placeholders/ImportAnswerPlaceholder.jsx";
import ResearchOutputSelector from "../../../researchOutputSelector/ResearchOutputSelector.jsx";
import CustomModal from "../../../../../../components/ui/customModal/CustomModal.jsx";

import * as madmpFragment from "../../../../../../api/madmpFragment.js";
import { FormsContext } from "../../../../../../context/FormsContext.jsx";

import useHandleNewAnswerResponse from "../../../../../../hooks/useHandleNewAnswerResponse.js";
import useFetchPlansData from "../../../../../../hooks/useFetchPlansData.js";

const EndButton = styled.div`
  display: flex;
  justify-content: end;
`;

function AnswerImportModal({
  shown,
  hide,
  questionId,
  researchOutputId,
  className = null,
  dataType = null,
  setAnswer,
}) {
  const { t } = useTranslation();
  const { setFormData, setLoadedTemplates } = useContext(FormsContext);
  const { data: plansData, loading } = useFetchPlansData(
    dataType,
    className,
    shown,
  );
  const [selectedResearchOutput, setSelectedResearchOutput] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answerLoading, setAnswerLoading] = useState(true);

  const modalRef = useRef(null);

  /**
   * Memoized values
   */
  const handleNewAnswerResponse = useHandleNewAnswerResponse();

  /**
   * USE EFFECTS
   */
  useEffect(() => {
    if (!selectedResearchOutput) return;

    madmpFragment
      .getFragmentFromParameters(selectedResearchOutput.id, className)
      .then(({ data }) => {
        setSelectedAnswer(data);
        setAnswerLoading(false);
      })
      .catch((err) => {
        console.log(err);
        setAnswerLoading(false);
      });
  }, [selectedResearchOutput]);

  const handleAnswerImport = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    let response;
    try {
      response = await madmpFragment.importFragment(
        researchOutputId,
        questionId,
        selectedAnswer.fragment_id,
      );
    } catch {
      return toast.error(t("errorAnswerImport"));
    }

    if (!response) {
      return toast.error(t("errorAnswerImport"));
    }

    if (response.data.answer_created) {
      handleNewAnswerResponse(response.data, questionId, setAnswer);
    } else {
      setFormData({ [response.data.fragment.id]: response.data.fragment });
      setLoadedTemplates((prev) => ({
        ...prev,
        [response.data.template.name]: response.data.template,
      }));
    }

    hide();
    return toast.success(t("answerImportSuccess"));
  };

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
          id={`#import-answer-title-${questionId}-research-output-${researchOutputId}`}
        >
          {t("importAnswer")}
        </CustomModal.Title>
      </CustomModal.Header>
      <CustomModal.Body style={{ borderRadius: "0 0 10px 10px" }}>
        {loading && <ImportAnswerPlaceholder />}

        {!loading && (
          <div style={{ margin: "25px" }}>
            <ResearchOutputSelector
              researchOutputId={researchOutputId}
              plansData={plansData}
              loading={loading}
              excludeOwnPlan={false}
              selectedResearchOutput={selectedResearchOutput}
              setSelectedResearchOutput={setSelectedResearchOutput}
              infoMessage={t("canReuseResearchOutputInfoFromPlans")}
              className={className}
              dataType={dataType}
            />
            {selectedResearchOutput && (
              <>
                {answerLoading && (
                  <Placeholder
                    as="div"
                    animation="wave"
                    style={{ margin: "25px" }}
                  >
                    <Placeholder
                      as={Card}
                      style={{ margin: "10px", height: "30px", width: "100%" }}
                    />
                  </Placeholder>
                )}
                {!answerLoading && (
                  <Alert
                    variant="warning"
                    data-testid="answer-import-selected-import-message"
                  >
                    <Trans
                      t={t}
                      i18nKey="answerImportFormMessage"
                      values={{
                        templateName: selectedAnswer.template_name,
                      }}
                    />
                  </Alert>
                )}
              </>
            )}
            <EndButton>
              <Button
                data-testid="answer-import-button"
                variant="primary"
                style={{ backgroundColor: "var(--rust)", color: "white" }}
                onClick={(e) => handleAnswerImport(e)}
                disabled={!selectedResearchOutput && (answerLoading || loading)}
              >
                {loading && (
                  <Spinner
                    as="span"
                    animation="grow"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                  />
                )}
                {t("import")}
              </Button>
            </EndButton>
          </div>
        )}
      </CustomModal.Body>
    </CustomModal>
  );
}

export default AnswerImportModal;
