import type { GraphQLBackedConnector } from '@microsoft/rayfin-connector-fabric-graphql';
import type { ConnectorConfig } from '@microsoft/rayfin-connectors';

import { Components } from './Components.js';

export { Components } from './Components.js';

export const connectorConfig = {
  connector: 'fabric-sqldatabase',
  operations: ['read', 'create', 'update', 'delete'],
  entities: { Components },
} as const satisfies ConnectorConfig;

export type ComponentsSchema = GraphQLBackedConnector<
  { Components: typeof Components },
  typeof connectorConfig
>;
