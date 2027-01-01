import { ApiError, respond } from "~/server/api";

export const loader = () =>
  respond(async () => {
    throw new ApiError(404, "not_found", "Not found.");
  });
