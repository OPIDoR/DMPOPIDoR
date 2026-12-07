import { DriverProvider } from "./context/DriverContext.jsx";
import Driver from "./components/Driver.jsx";

const DriverComponent = (props) => (
  <DriverProvider>
    <Driver {...props} />
  </DriverProvider>
);

export default DriverComponent;
