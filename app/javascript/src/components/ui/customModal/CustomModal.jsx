import { forwardRef } from "react";

import CustomModalHeader from "./components/CustomModalHeader";
import CustomModalTitle from "./components/CustomModalTitle";
import CustomModalBody from "./components/CustomModalBody";
import CustomModalFooter from "./components/CustomModalFooter";
import CustomModalSpacer from "./components/CustomModalSpacer";

const CustomModal = forwardRef((props, ref) => {
  const {
    className,
    style,
    children,
    ariaLabelledby,
    ariaDescribedby,
    ariaLabel,
    show = false,
  } = props;

  const modalStyles = {
    display: show ? "block" : "none",
    position: "absolute",
    zIndex: 15,
    background: "var(--white)",
    borderRadius: "10px",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    color: "var(--white)",
    width: "540px", // 'calc(100% - 30px)'
    top: 15,
    right: "15px",
    border: "1px solid var(--dark-blue)",
    paddingBottom: "10px",
  };

  return (
    <div
      ref={ref}
      style={{ ...modalStyles, ...style }}
      className={className}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
    >
      {children}
    </div>
  );
});

CustomModal.displayName = "CustomModal";

export default Object.assign(CustomModal, {
  Header: CustomModalHeader,
  Title: CustomModalTitle,
  Body: CustomModalBody,
  Footer: CustomModalFooter,
  Spacer: CustomModalSpacer,
});
