import { useEffect, useState } from "react";
import * as researchOutput from "../api/researchOutput.js";

function useFetchPlansData(dataType = null, className = null, shown = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shown) return;

    researchOutput.getPlans(className, dataType).then(({ data }) => {
      setData(data.plans);
      setLoading(false);
    });
  }, [shown, dataType, className]);

  return { data, loading };
}
export default useFetchPlansData;
