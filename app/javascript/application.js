/* eslint no-console:0 */

import "core-js/stable";
import "regenerator-runtime/runtime";

// Pull in Bootstrap JS functionality
import * as bootstrap from "bootstrap";
import "@hotwired/turbo-rails";

// Utilities
import "./src/legacy/utils/accordion";
import "./src/legacy/utils/autoComplete";
import "./src/legacy/utils/externalLink";
import "./src/legacy/utils/modalSearch";
import "./src/legacy/utils/outOfFocus";
import "./src/legacy/utils/paginable.js";
import "./src/legacy/utils/panelHeading";
import "./src/legacy/utils/requiredField.js";
import "./src/legacy/utils/tabHelper";
import "./src/legacy/utils/tooltipHelper";
// import './src/utils/cookiebanner';
import "./src/legacy/utils/autoNumericHelper";

// Specific functions from the Utilities files that will be made available to
// the js.erb templates in the `window.x` statements below
import {
  renderAlert,
  renderNotice,
} from "./src/legacy/utils/notificationHelper.js";
import toggleSpinner from "./src/legacy/utils/spinner.js";

// View specific JS
import "./src/legacy/answers/conditions";
import "./src/legacy/answers/edit";
import "./src/legacy/devise/invitations/edit";
import "./src/legacy/devise/passwords/edit";
import "./src/legacy/devise/registrations/edit";
import "./src/legacy/devise/registrations/new";
import "./src/legacy/orgs/adminEdit.js";
import "./src/legacy/orgs/shibbolethDs.js";
import "./src/legacy/plans/download.js";
import "./src/legacy/plans/index";
import "./src/legacy/plans/researchOutputs.js";
import "./src/legacy/plans/share.js";
import "./src/legacy/publicTemplates/show.js";
import "./src/legacy/roles/edit.js";
import "./src/legacy/shared/createAccountForm.js";
import "./src/legacy/shared/signInForm.js";
import "./src/legacy/usage/index";
import "./src/legacy/users/adminGrantPermissions.js";
import "./src/legacy/users/notificationPreferences.js";
import "./src/legacy/shared/navigation.js";

// OrgAdmin view specific JS
import "./src/legacy/orgAdmin/conditions/updateConditions.js";
import "./src/legacy/orgAdmin/phases/newEdit";
import "./src/legacy/orgAdmin/phases/preview";
import "./src/legacy/orgAdmin/phases/show";
import "./src/legacy/orgAdmin/questionOptions/index";
import "./src/legacy/orgAdmin/questions/sharedEventHandlers.js";
import "./src/legacy/orgAdmin/sections/index";
import "./src/legacy/orgAdmin/templates/edit.js";
import "./src/legacy/orgAdmin/templates/index";
import "./src/legacy/orgAdmin/templates/new.js";

// SuperAdmin view specific JS
import "./src/legacy/superAdmin/apiClients/form.js";
import "./src/legacy/superAdmin/notifications/edit.js";
import "./src/legacy/superAdmin/themes/newEdit.js";
import "./src/legacy/superAdmin/users/edit.js";

import "./src/legacy/jquery.js";
import "./controllers/index.js";

// Altcha (reCaptcha alternative)
import "altcha";
import "altcha/i18n/fr-fr";
import "altcha/i18n/en";

window.renderAlert = renderAlert;
window.renderNotice = renderNotice;
window.toggleSpinner = toggleSpinner;

window.bootstrap = bootstrap;
