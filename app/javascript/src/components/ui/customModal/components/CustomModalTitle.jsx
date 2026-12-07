const titleStyle = {
  color: "var(--white)",
  fontSize: "20px",
  fontFamily: '"Helvetica Neue", sans-serif',
};

function CustomModalTitle({ className, style, children }) {
  return (
    <div
      data-testid="inner-modal-title"
      style={{ ...titleStyle, ...style }}
      className={className}
    >
      {children}
    </div>
  );
}

export default CustomModalTitle;
