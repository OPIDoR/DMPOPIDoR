import { useState, useRef, useContext } from "react";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";

import CustomButton from "../../../../../../components/ui/CustomButton.jsx";
import CustomSpinner from "../../../../../../components/feedback/CustomSpinner.jsx";
import CustomError from "../../../../../../components/feedback/CustomError.jsx";
import CustomModal from "../../../../../../components/ui/customModal/CustomModal.jsx";
import { GlobalContext } from "../../../../../../context/GlobalContext.jsx";
import { FormsContext } from "../../../../../../context/FormsContext.jsx";

import * as madmpFragment from "../../../../../../api/madmpFragment.js";
import swalUtils from "../../../../../../utils/swalUtils.js";
import { getErrorMessage } from "../../../../../../utils/utils.js";
import { createFormLabel } from "../../../../../../utils/GeneratorUtils.js";

function RunsModal({ shown, hide, scriptsData, fragmentId }) {
  const { t } = useTranslation();
  const { locale, setClients } = useContext(GlobalContext);
  const { setFormData } = useContext(FormsContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const modalRef = useRef(null);

  const handleRunScript = (scriptName) => {
    if (
      scriptsData?.apiClient &&
      scriptName.toLocaleLowerCase().includes("notifyer")
    ) {
      Swal.fire({
        ...swalUtils.defaultConfirmConfig(t),
        text: t(
          "By using this notification, you will allow {{clientName}} to access the full content of your plan. Do you confirm ?",
          { clientName: scriptsData?.apiClient?.name },
        ),
      }).then((result) => {
        if (result.isConfirmed) executeScript(scriptName);
      });
    } else {
      executeScript(scriptName);
    }
  };

  const handleCloseError = () => {
    setError(null);
    setLoading(false);
  };

  function executeScript(scriptName) {
    setLoading(true);
    madmpFragment
      .runScript(fragmentId, scriptName)
      .then((res) => {
        if (res.data.needs_reload) {
          setFormData({
            [fragmentId]: {
              ...res.data.fragment,
              template_name: res.data.template_name,
            },
          });
          setSuccess(t("newDataAvailableInForm"));
        } else {
          setSuccess(res.data.message);
        }
        setClients(res?.data?.clients || []);
      })
      .catch((error) => {
        const errorMessage = getErrorMessage(error);
        setError({
          home: false,
          code: error.response.status,
          error: errorMessage,
        });
      })
      .finally(() => {
        setLoading(false);
      });
  }

  return (
    <CustomModal show={shown} ref={modalRef}>
      <CustomModal.Header
        closeButton
        expandButton
        ref={modalRef}
        onClose={() => {
          hide();
          setError(null);
          setSuccess(null);
        }}
      >
        <CustomModal.Title>{t("tools")}</CustomModal.Title>
      </CustomModal.Header>
      <CustomModal.Body style={{ backgroundColor: "white" }}>
        {loading && <CustomSpinner isOverlay={true} />}
        {!loading && error && (
          <CustomError
            error={error}
            showWarning={false}
            handleClose={handleCloseError}
          />
        )}
        {!error && (
          <>
            {scriptsData.scripts.map((script, idx) => (
              <div key={idx} data-testid={`script-${idx}`}>
                <CustomButton
                  handleClick={() => handleRunScript(script.name)}
                  title={createFormLabel(script, locale)}
                  buttonColor={"white"}
                  position="center"
                />
                <span data-testid={`script-tooltip-${idx}`}>
                  {script?.[`tooltip@${locale}`]}
                </span>
              </div>
            ))}
          </>
        )}
      </CustomModal.Body>
      <CustomModal.Footer>
        {success && (
          <span style={{ color: "var(--green)", fontWeight: "bold" }}>
            {success}
          </span>
        )}
      </CustomModal.Footer>
    </CustomModal>
  );
}

export default RunsModal;
