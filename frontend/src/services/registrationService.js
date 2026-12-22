import { authRequest } from "./api";
import { createRegistrationClient } from "./registrationClient";

const registration = createRegistrationClient(authRequest);

export const getRegistrationMode = registration.getMode;
export const sendRegistrationCode = registration.start;
export const createVerifiedAccount = registration.complete;
