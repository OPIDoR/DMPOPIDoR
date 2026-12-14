import { useTranslation } from "react-i18next";
import { Tooltip as ReactTooltip } from "react-tooltip";
import { FaPenToSquare, FaXmark } from "react-icons/fa6";

import { parsePattern } from "../../../../utils/GeneratorUtils";

import CustomSelect from "../../../../components/ui/CustomSelect";

import * as styles from "../../../../styles/form.module.css";
import SortableTable from "../../../../components/data/SortableTable";
import { useMemo } from "react";

function PersonsList({
  personsList,
  handleEdit,
  handleDelete,
  roleOptions,
  defaultRole,
  handleSelectRole,
  parent = "form",
  templateToString = [],
  tableHeader = null,
  overridable = false,
  readonly = false,
  isRoleConst = false,
}) {
  const { t } = useTranslation();

  const columns = [
    {
      key: "person",
      label: tableHeader,
      style: { width: "50%" },
      render: (el, idx) => (
        <>
          <div className={styles.cell_content}>
            <div>
              {parsePattern(
                el.person,
                templateToString.length > 0
                  ? templateToString
                  : ["$.lastName", " ", "$.firstName"],
              )}{" "}
            </div>
            {!readonly && (
              <div className={styles.table_container}>
                {parent === "form" && (
                  <>
                    <ReactTooltip
                      id="contributor-edit-button"
                      place="bottom"
                      effect="solid"
                      variant="info"
                      content={t("edit")}
                    />
                    <FaPenToSquare
                      data-testid={`persons-list-row-edit-btn-${idx}`}
                      data-tooltip-id="contributor-edit-button"
                      onClick={(e) => handleEdit(e, idx)}
                      className={styles.icon}
                    />
                  </>
                )}
                <ReactTooltip
                  id="contributor-delete-button"
                  place="bottom"
                  effect="solid"
                  variant="info"
                  content={t("delete")}
                />
                <FaXmark
                  data-testid={`persons-list-row-delete-btn-${idx}`}
                  data-tooltip-id="contributor-delete-button"
                  onClick={(e) => handleDelete(e, idx)}
                  className={styles.icon}
                />
              </div>
            )}
          </div>
        </>
      ),
    },
    {
      key: "roles",
      label: t("roles"),
      render: (el, idx) => (
        <>
          {isRoleConst && defaultRole}
          {roleOptions && !isRoleConst && (
            <CustomSelect
              onSelectChange={(e) => handleSelectRole(e, idx)}
              options={roleOptions}
              selectedOption={{
                label: el.role || defaultRole,
                value: el.role || defaultRole,
              }}
              name="role"
              isDisabled={readonly}
              overridable={overridable}
            />
          )}
        </>
      ),
    },
  ];

  const filteredPersonsList = useMemo(
    () => personsList.filter((el) => el.action !== "delete"),
    [personsList],
  );

  return (
    <SortableTable
      data={filteredPersonsList}
      columns={columns}
      tableProps={{ hover: true, striped: true }}
      style={{ marginTop: "20px" }}
    />
  );
}

export default PersonsList;
