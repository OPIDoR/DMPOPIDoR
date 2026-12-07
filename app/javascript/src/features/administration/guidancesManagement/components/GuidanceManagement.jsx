import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Col, Form, InputGroup, Row } from "react-bootstrap";
import { useNavigate } from "react-router";
import { FaSearch } from "react-icons/fa";
import Swal from "sweetalert2";

import * as styles from "../styles/guidance_edition.module.css";
import * as tablesStyles from "../../../../styles/tables.module.css";

import * as guidancesManagement from "../api/guidancesManagement";

import { GlobalContext } from "../../../../context/GlobalContext";
import GuidanceGroupList from "./GuidanceGroupList";
import CustomSpinner from "../../../../components/feedback/CustomSpinner";
import GuidanceList from "./GuidanceList";
import swalUtils from "../../../../utils/swalUtils";
import CustomButton from "../../../../components/ui/CustomButton";

function GuidanceManagement() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { locale } = useContext(GlobalContext);
  const [guidanceGroups, setGuidanceGroups] = useState([]);
  const [guidances, setGuidances] = useState([]);
  const [displayedGuidances, setDisplayedGuidances] = useState([]);
  const [guidanceSearchCriteria, setGuidanceSearchCriteria] = useState("");
  const [loading, setLoading] = useState(true);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      filterGuidances();
    }
  };

  const filterGuidances = () => {
    const filteredGuidances = guidances?.filter(
      (guidance) =>
        guidance.text
          .toLowerCase()
          .includes(guidanceSearchCriteria.toLowerCase()) ||
        guidance.guidance_group
          .toLowerCase()
          .includes(guidanceSearchCriteria.toLowerCase()),
    );
    setDisplayedGuidances(filteredGuidances);
  };

  /**
   * Guidance Group Management Functions
   */

  const handleGuidanceGroupEdit = (guidanceGroupId) => {
    navigate(`guidance_groups/${guidanceGroupId}/edit`);
  };
  const handleGuidanceGroupDelete = (guidanceGroupId) => {
    Swal.fire(swalUtils.defaultConfirmConfig(t)).then((result) => {
      if (result.isConfirmed) {
        setLoading(true);
        guidancesManagement
          .deleteGuidanceGroup(guidanceGroupId)
          .then((res) => {
            setGuidanceGroups(res.data.guidance_groups);
            toast.success(res.data.message);
          })
          .catch((error) => {
            console.error(error);
            toast.error(error.data.message);
          })
          .finally(() => {
            setLoading(false);
          });
      }
    });
  };
  const handleGuidanceGroupPublication = (guidanceGroupId, published) => {
    setLoading(true);
    const handlePublicationMethod = published
      ? guidancesManagement.unpublishGuidanceGroup
      : guidancesManagement.publishGuidanceGroup;

    handlePublicationMethod(guidanceGroupId)
      .then((res) => {
        setGuidanceGroups((prevGuidanceGroups) =>
          prevGuidanceGroups.map((guidanceGroup) =>
            guidanceGroup.id == guidanceGroupId
              ? { ...guidanceGroup, published: !published }
              : guidanceGroup,
          ),
        );
        toast.success(res.data.message);
      })
      .catch((error) => {
        console.error(error);
        toast.error(t("publicationError"));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  /**
   * Guidance Management Functions
   */

  const handleGuidanceEdit = (guidanceId) => {
    navigate(`guidances/${guidanceId}/edit`, {
      state: {
        guidanceGroups: guidanceGroups.map((gg) => ({
          ...gg,
          label: gg.name,
        })),
        guidanceGroup: guidances.find((g) => g.id === guidanceId),
      },
    });
  };

  const handleGuidanceDelete = (guidanceId) => {
    Swal.fire(swalUtils.defaultConfirmConfig(t)).then((result) => {
      if (result.isConfirmed) {
        setLoading(true);
        guidancesManagement
          .deleteGuidance(guidanceId)
          .then((res) => {
            setGuidances(res.data.guidances);
            toast.success(res.data.message);
          })
          .catch((error) => {
            console.error(error);
            toast.error(error.data.message);
          })
          .finally(() => {
            setLoading(false);
          });
      }
    });
  };
  const handleGuidancePublication = (guidanceId, published) => {
    setLoading(true);
    const handlePublicationMethod = published
      ? guidancesManagement.unpublishGuidance
      : guidancesManagement.publishGuidance;

    handlePublicationMethod(guidanceId)
      .then((res) => {
        setGuidances((prevGuidances) =>
          prevGuidances.map((guidance) =>
            guidance.id == guidanceId
              ? { ...guidance, published: !published }
              : guidance,
          ),
        );
        toast.success(res.data.message);
      })
      .catch((error) => {
        console.error(error);
        toast.error(t("publicationError"));
      })
      .finally(() => {
        setLoading(false);
      });
  };
  /**
   * USE EFFECTS
   */

  useEffect(() => {
    i18n.changeLanguage(locale.substring(0, 2));
  }, [locale]);

  useEffect(() => {
    filterGuidances();
  }, [guidances]);

  useEffect(() => {
    guidancesManagement
      .getGuidanceGroupsData()
      .then((res) => {
        setGuidanceGroups(res.data.guidance_groups);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    guidancesManagement
      .getGuidancesData()
      .then((res) => {
        setGuidances(res.data.guidances);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  /**
   * RENDERING
   */

  return (
    <div style={{ position: "relative" }}>
      {loading && <CustomSpinner isOverlay={true} />}
      <Row>
        <Col md={12}>
          <h1>{t("guidance")}</h1>
          <p className={styles.paragraph}>{t("guidanceEditionPageInfo")}</p>
        </Col>
      </Row>
      <Row>
        <Col md={12}>
          <h2>{t("guidanceGroupList")}</h2>
          <GuidanceGroupList
            guidanceGroups={guidanceGroups}
            handleEdit={handleGuidanceGroupEdit}
            handleDelete={handleGuidanceGroupDelete}
            handlePublication={handleGuidanceGroupPublication}
          />
          <CustomButton
            handleClick={() => navigate("guidance_groups/new")}
            title={t("createGuidanceGroup")}
            buttonColor="rust"
            position="start"
          ></CustomButton>
        </Col>
      </Row>
      <Row>
        <Col md={12}>
          <h2>{t("guidanceList")}</h2>
          <p className={styles.paragraph}>{t("writeGuidanceByThemes")}</p>
          <p className={styles.paragraph}>{t("guidanceForFunders")}</p>

          <Row className="mb-3">
            <InputGroup
              className="col-md-4"
              style={{ height: "50px", marginTop: "5px" }}
            >
              <InputGroup.Text className={tablesStyles.admin_search_bar}>
                <FaSearch />
              </InputGroup.Text>
              <Form.Control
                value={guidanceSearchCriteria}
                onChange={(e) => setGuidanceSearchCriteria(e.target.value)}
                onKeyDown={(e) => handleKeyDown(e)}
                aria-label="Guidance Search"
                aria-describedby="search-addon"
              />
            </InputGroup>
            <Col
              md={8}
              className="text-right"
              style={{ paddingLeft: "10px", height: "50px" }}
            >
              <CustomButton
                handleClick={filterGuidances}
                title={t("search")}
                buttonColor="rust"
                position="start"
              />
            </Col>
          </Row>
          <GuidanceList
            guidances={displayedGuidances}
            handleEdit={handleGuidanceEdit}
            handleDelete={handleGuidanceDelete}
            handlePublication={handleGuidancePublication}
          />
          <CustomButton
            handleClick={() => navigate("guidances/new")}
            title={t("createGuidance")}
            buttonColor="rust"
            position="start"
          ></CustomButton>
        </Col>
      </Row>
    </div>
  );
}

export default GuidanceManagement;
