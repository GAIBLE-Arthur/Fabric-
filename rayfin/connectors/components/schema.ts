import type { GraphQLBackedConnector } from '@microsoft/rayfin-connector-fabric-graphql';
import type { ConnectorConfig } from '@microsoft/rayfin-connectors';

import { ComponentsPOC } from './ComponentsPOC.js';

export { ComponentsPOC } from './ComponentsPOC.js';

export const connectorConfig = {
  connector: 'fabric-sqldatabase',
  operations: ['read', 'create', 'update', 'delete'],
  entities: { ComponentsPOC },
} as const satisfies ConnectorConfig;

export type ComponentsSchema = GraphQLBackedConnector<
  { ComponentsPOC: typeof ComponentsPOC },
  typeof connectorConfig
>;
