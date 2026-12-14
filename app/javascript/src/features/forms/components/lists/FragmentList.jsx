import { FaPenToSquare, FaEye, FaXmark } from "react-icons/fa6";
import DOMPurify from "dompurify";

import { parsePattern } from "../../../../utils/GeneratorUtils";

import * as styles from "../../../../styles/form.module.css";
import { useMemo } from "react";
import SortableTable from "../../../../components/data/SortableTable";

function FragmentList({
  fragmentsList,
  handleEdit,
  handleDelete,
  parent = "form",
  templateToString = [],
  tableHeader = null,
  readonly = false,
  isConst = false,
}) {
  const edit = !readonly;

  const columns = [
    {
      key: "fragment",
      label: tableHeader,
      style: { wordBreak: "break-word" },
      render: (el) => DOMPurify.sanitize(parsePattern(el, templateToString)),
    },
    {
      key: "roles",
      label: "Actions",
      style: { width: "200px" },
      render: (el, idx) => (
        <div className={styles.table_container}>
          {parent === "form" && edit && !isConst && (
            <FaPenToSquare
              data-testid={`fragment-list-row-edit-btn-${idx}`}
              size={18}
              onClick={() => handleEdit(idx)}
              className={styles.icon}
            />
          )}
          {(isConst || readonly) && parent === "form" && (
            <FaEye
              data-testid={`fragment-list-row-show-btn-${idx}`}
              size={18}
              onClick={() => handleEdit(idx)}
              className={styles.icon}
            />
          )}
          {(edit || (edit && isConst)) && (
            <FaXmark
              data-testid={`fragment-list-row-delete-btn-${idx}`}
              onClick={() => handleDelete(idx)}
              size={18}
              className={styles.icon}
            />
          )}
        </div>
      ),
    },
  ];

  const filteredFragmentsList = useMemo(
    () => fragmentsList.filter((el) => el.action !== "delete"),
    [fragmentsList],
  );
  return (
    <SortableTable
      data={filteredFragmentsList}
      columns={columns}
      header={false}
      tableProps={{ hover: true, striped: true }}
      style={{ marginTop: "20px" }}
    />
  );
}

export default FragmentList;
