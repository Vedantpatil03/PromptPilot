import { authRequest } from "./api";
import { createPasswordResetClient } from "./passwordResetClient";

const recovery = createPasswordResetClient(authRequest);
export const getPasswordResetStatus = recovery.getStatus;
export const requestPasswordResetCode = recovery.start;
export const completePasswordReset = recovery.complete;
