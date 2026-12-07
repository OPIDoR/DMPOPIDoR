import { useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { FaXmark } from "react-icons/fa6";

import * as styles from "./styles/form_selector.module.css";

import * as madmpFragment from "../../api/madmpFragment.js";
import * as formSelectorApi from "./api/formSelector.js";
import { FormsContext } from "../../context/FormsContext.jsx";
import CustomSelect from "../../components/ui/CustomSelect.jsx";
import CustomSpinner from "../../components/feedback/CustomSpinner.jsx";

const headerStyle = {
  color: "var(--white)",
  backgroundColor: "var(--dark-blue)",
  display: "flex",
  justifyContent: "space-between",
  padding: "0 10px",
  boxSizing: "border-box",
  verticalAlign: "middle",
  borderRadius: "10px 10px 0 0",
  alignItems: "center",
};

function FormSelector({
  classname,
  dataType,
  topic,
  displayedTemplate,
  setTemplateName,
  formSelector,
}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(displayedTemplate);
  const { setLoadedTemplates, setFormSelector } = useContext(FormsContext);

  const handleSelectTemplate = (e) => {
    setSelectedTemplate(e.object);
    setLoading(true);
    madmpFragment
      .getSchemaByName(e.object.name)
      .then((res) => {
        setTemplateName(e.object.name);
        setLoadedTemplates((prev) => ({ ...prev, [e.object.name]: res.data }));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  /**
   * USE EFFECTS
   */

  useEffect(() => {
    formSelectorApi
      .getAvailableForms(classname, dataType, topic)
      .then(({ data }) => {
        setAvailableTemplates(data);
        setFormSelector((prev) => ({ ...prev, [classname]: data?.length > 1 }));
        data.forEach((template) => {
          setLoadedTemplates((prev) => ({
            ...prev,
            [template.name]: template,
          }));
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [classname, dataType]);

  /**
   * RENDERING
   */

  return (
    <>
      {availableTemplates.length > 1 && (
        <>
          {formSelector.shown && (
            <div className={styles.container} style={{ position: "relative" }}>
              {selectedTemplate && (
                <>
                  {loading && <CustomSpinner isOverlay={true}></CustomSpinner>}
                  <div style={{ ...headerStyle }}>
                    <label htmlFor={classname} style={{ fontSize: "large" }}>
                      {t("selectFormToAnswerQuestion")}
                    </label>
                    <div id="header-actions">
                      <ReactTooltip
                        id={`${classname}-form-selector-close-button`}
                        place="bottom"
                        effect="solid"
                        variant="info"
                        content={t("close")}
                      />
                      <FaXmark
                        data-tooltip-id={`${classname}-form-selector-close-button`}
                        onClick={() => formSelector.hide()}
                        variant="info"
                        size={24}
                        style={{
                          margin: "8px 5px 0 5px",
                          cursor: "pointer",
                          color: "white",
                        }}
                      />
                    </div>
                  </div>
                  <p style={{ color: "var(--white)", padding: "0 10px" }}>
                    <i>{t("selectFormFromList")}</i>
                  </p>
                  <CustomSelect
                    propName={classname}
                    onSelectChange={handleSelectTemplate}
                    options={availableTemplates.map((tplt) => ({
                      value: tplt.id,
                      label: tplt.label,
                      object: tplt,
                    }))}
                    selectedOption={selectedTemplate}
                  />
                </>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

export default FormSelector;
