import axios from "axios";

const getAvailableForms = async (className, dataType, topic) =>
  axios.get(
    `/madmp_schemas?classname=${className}&data_type=${dataType}&topic=${topic}`,
  );

export { getAvailableForms };
