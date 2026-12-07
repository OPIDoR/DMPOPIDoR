import { useEffect, useState, useContext } from "react";
import { Col, Row } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import Swal from "sweetalert2";

import { GlobalContext } from "../../../context/GlobalContext.jsx";
import Forms from "../../../context/FormsContext.jsx";

import * as madmpFragment from "../../../api/madmpFragment.js";

import * as feedbackStyles from "../../../styles/feedback.module.css";

import { checkFragmentExists } from "../../../utils/JsonFragmentsUtils.js";
import swalUtils from "../../../utils/swalUtils.js";

import CustomButton from "../../../components/ui/CustomButton.jsx";
import CustomSpinner from "../../../components/feedback/CustomSpinner.jsx";
import ContributorsList from "./ContributorsList.jsx";
import ModalForm from "../../forms/ModalForm.jsx";

function ContributorsTab({ readonly, isClassic }) {
  const { t, i18n } = useTranslation();
  const { locale, dmpId, planId } = useContext(GlobalContext);
  const [index, setIndex] = useState(null);
  const [show, setShow] = useState(false);
  const [template, setTemplate] = useState(null);
  const [contributors, setContributors] = useState([]);
  const [fragmentId, setFragmentId] = useState(null);
  const [editedPerson, setEditedPerson] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleSave = async (data) => {
    setLoading(true);
    if (
      checkFragmentExists(
        contributors.map((c) => c.data),
        data,
        template.schema.unicity,
      )
    ) {
      setError(t("recordAlreadyExists"));
    } else if (index !== null && fragmentId) {
      madmpFragment
        .saveFragment(fragmentId, data)
        .then((res) => {
          setContributors((prev) =>
            prev.map((c) =>
              c.id === fragmentId ? { ...c, data: res.data.fragment } : c,
            ),
          );
        })
        .catch((error) => {
          setError(error);
        });
    } else {
      madmpFragment
        .createFragment(data, template.id, dmpId)
        .then((res) => {
          setContributors((prev) => [
            {
              id: res.data.fragment.id,
              data: res.data.fragment,
              roles: [],
            },
            ...prev,
          ]);
        })
        .catch((error) => {
          setError(error);
        });
    }
    document
      .querySelector("#plan-title")
      .scrollIntoView({ behavior: "smooth", block: "start" });
    handleClose();
    setLoading(false);
  };

  const handleClose = () => {
    setShow(false);
    setEditedPerson({});
    setFragmentId(null);
  };

  const handleEdit = (contributor) => {
    setEditedPerson(contributor.data);
    setFragmentId(contributor.id);
    setShow(true);
  };

  const handleDelete = (contributor) => {
    const fragmentId = contributor.id;

    Swal.fire(swalUtils.defaultConfirmConfig(t)).then((result) => {
      if (result.isConfirmed) {
        madmpFragment
          .destroyContributor(fragmentId)
          .then(() => {
            setContributors(contributors.filter((c) => c.id !== fragmentId));
          })
          .catch(() => {
            Swal.fire(swalUtils.defaultDeleteErrorConfig(t, "contributor"));
          });
      }
    });
  };

  /**
   * USE EFFECTS
   */

  useEffect(() => {
    madmpFragment
      .getContributors(planId)
      .then((res) => {
        setContributors(res.data.contributors);
        setTemplate(res.data.template);
      })
      .catch((error) => setError(error))
      .finally(() => setLoading(false));
  }, [planId]);

  useEffect(() => {
    i18n.changeLanguage(locale.substring(0, 2));
  }, [planId, locale]);

  /**
   * RENDERING
   */

  return (
    <Row>
      <Col md={12}>
        <p>{t("listOfPersons")}</p>
        <p>{t("assigningRoles")}</p>
      </Col>
      <Col md={12}>
        <Forms>
          <div style={{ position: "relative" }}>
            {loading && <CustomSpinner isOverlay={true} />}
            <span className={feedbackStyles.errorMessage}>{error}</span>
            <ContributorsList
              contributors={contributors}
              template={template}
              handleEdit={handleEdit}
              handleDelete={handleDelete}
              readonly={readonly}
            />
            {template && show && (
              <ModalForm
                fragmentId={fragmentId}
                data={editedPerson}
                template={template}
                mainFormDataType={"dataset"}
                mainFormTopic={"generic"}
                label={t("editPersonOrOrg")}
                readonly={readonly}
                show={show}
                handleSave={handleSave}
                handleClose={handleClose}
              />
            )}
            {!readonly && isClassic ? (
              <CustomButton
                handleClick={() => {
                  setShow(true);
                  setIndex(null);
                }}
                title={t("addPersonOrOrg")}
                buttonColor="rust"
                position="start"
              ></CustomButton>
            ) : null}
          </div>
        </Forms>
      </Col>
    </Row>
  );
}

export default ContributorsTab;
