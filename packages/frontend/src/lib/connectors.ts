//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import type {
  ConnectorConfigs,
  ConnectorsRuntime,
} from '@microsoft/rayfin-connectors';

import {
  connectorConfig as componentsConfig,
  type ComponentsSchema,
} from '../../../../rayfin/connectors/components/schema';

export type AppConnectorsSchema = { components: ComponentsSchema };

export const connectorConfigs = {
  components: componentsConfig,
} satisfies ConnectorConfigs<AppConnectorsSchema>;

export const connectorRuntimes: ConnectorsRuntime = {};
