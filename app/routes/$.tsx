import { data } from "react-router";

import { Fucked } from "~/components/Fucked";

export const loader = () => data(null, { status: 404 });

export default Fucked;
