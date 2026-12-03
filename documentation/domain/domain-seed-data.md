<img src="../../swarmag-ops-logo.png" title="" alt="swarmAg Operations System" data-align="center">

# swarmAg Operations System — Domain Seed Data

Canonical lists used to seed and align catalog data (services, asset types, facets).
Service SKUs and asset types should stay in sync with `source/domain` and any persisted records.

## 1. Services

## 2. Aerial Drone Services

| Description                    | Equipment | SKU        |
| ------------------------------ | --------- | ---------- |
| Pesticide, Herbicide           | XAG P150  | A-CHEM-01  |
| Fertilizer                     | XAG P150  | A-CHEM-02  |
| Seed                           | XAG P150  | A-SEED-01  |
| Pond Weeds & Algae             | DJI T30   | A-CHEM-03  |
| Pond Feeding                   | DJI T30   | A-FEED-01  |
| Precision Mapping              | DJI P4    | A-MAP-01   |
| Mesquite Herbicide             | XAG P150  | A-CHEM-04  |
| Commercial Greenhouse Painting | DJI T30   | A-PAINT-01 |

## 3. Ground Machinery Services

| Description                        | Equipment            | SKU        |
| ---------------------------------- | -------------------- | ---------- |
| Mesquite, Hackberry, et al Removal | John Deere Skidsteer | G-MITI-01  |
| Fence-line Tree Trimming           | Bobcat Toolcat       | G-FENCE-01 |
| Rock Removal, Regrade              | Skidsteer, Toolcat   | G-MACH-01  |
| Brush Hogging                      | Skidsteer, Toolcat   | G-BRUSH-01 |

## 4. Asset Types

| Description             |
| ----------------------- |
| Transport Truck         |
| Transport Trailer       |
| Skidsteer Vehicle       |
| Toolcat Vehicle         |
| Vehicle Tool Attachment |
| Mapping Drone           |
| Dispensing Drone        |
| Drone Spray Tank        |
| Drone Granular Hopper   |

## 5. Facets

### 5.1 Facet Catalog

A facet's name is unique within its aspect; §5.2 and §5.3 name facets by aspect and name.

| Aspect    | Bucket      | Facets                                                                                |
| --------- | ----------- | ------------------------------------------------------------------------------------- |
| Work      | Method      | Aerial, Ground                                                                        |
| Work      | Application | Liquid-Spray, Granular-Spread, Broadcast, Spot-Treatment                              |
| Work      | Mechanical  | Brush-Removal, Shredding, Tree-Trimming, Rock-Removal, Regrading                      |
| Work      | Survey      | Multispectral-Mapping, Site-Scouting                                                  |
| Target    | Brush       | Mesquite, Hackberry, Huisache, Cedar, Prickly-Pear                                    |
| Target    | Weeds       | Broadleaf-Weeds, Grasses                                                              |
| Target    | Aquatic     | Pond-Weeds, Algae                                                                     |
| Target    | Pests       | Insects, Fungal-Disease                                                               |
| Target    | Growth      | Fertility, Establishment, Fish-Feeding                                                |
| Target    | Ground      | Rocks, Grade                                                                          |
| Target    | Structures  | Greenhouse-Shading                                                                    |
| Site      | Land        | Rangeland, Pasture, Hay-Meadow, Row-Crop, Orchard, Food-Plot                          |
| Site      | Water       | Stock-Pond, Lake, Irrigation-Canal                                                    |
| Site      | Edges       | Fence-Line, Right-of-Way                                                              |
| Site      | Built       | Greenhouse                                                                            |
| Site      | Conditions  | Rocky-Ground, Steep-Terrain, Overhead-Lines, Sensitive-Neighbors                      |
| Activity  | Stage       | Assessment, Mobilization, Preparation, Preflight, Procedure, Cleanup, Records         |
| Activity  | Upkeep      | Maintenance, Calibration, Battery-Care, Inventory-Count                               |
| Equipment | Platform    | Dispensing-Drone, Mapping-Drone, Skidsteer, Toolcat, Truck, Trailer                   |
| Equipment | Payload     | Spray-Tank, Granular-Hopper, Multispectral-Camera                                     |
| Equipment | Attachment  | Mulcher, Grapple, Brush-Cutter, Tree-Shear, Root-Rake                                 |
| Equipment | Support     | Power, Mixing, Water-Supply, RTK-Base                                                 |
| Material  | Kind        | Herbicide, Insecticide, Fungicide, Algaecide, Adjuvant, Fertilizer, Seed, Feed, Paint |
| Material  | Form        | Liquid, Granular                                                                      |
| Material  | Handling    | Restricted-Use, Aquatic-Label, Licensed-Applicator                                    |

### 5.2 Service Facets

| SKU        | Work                                             | Target                                            | Site                                         | Material                                                         |
| ---------- | ------------------------------------------------ | ------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------- |
| A-CHEM-01  | Aerial, Liquid-Spray, Broadcast                  | Broadleaf-Weeds, Grasses, Insects, Fungal-Disease | Row-Crop, Pasture, Hay-Meadow                | Herbicide, Insecticide, Fungicide, Liquid, Licensed-Applicator   |
| A-CHEM-02  | Aerial, Liquid-Spray, Granular-Spread, Broadcast | Fertility                                         | Row-Crop, Pasture, Hay-Meadow                | Fertilizer, Liquid, Granular                                     |
| A-SEED-01  | Aerial, Granular-Spread, Broadcast               | Establishment                                     | Pasture, Food-Plot, Row-Crop                 | Seed, Granular                                                   |
| A-CHEM-03  | Aerial, Liquid-Spray, Spot-Treatment             | Pond-Weeds, Algae                                 | Stock-Pond, Lake, Irrigation-Canal           | Herbicide, Algaecide, Liquid, Aquatic-Label, Licensed-Applicator |
| A-FEED-01  | Aerial, Granular-Spread                          | Fish-Feeding                                      | Stock-Pond, Lake                             | Feed, Granular                                                   |
| A-MAP-01   | Aerial, Multispectral-Mapping                    |                                                   |                                              |                                                                  |
| A-CHEM-04  | Aerial, Liquid-Spray, Broadcast                  | Mesquite, Huisache                                | Rangeland, Pasture                           | Herbicide, Adjuvant, Liquid, Licensed-Applicator                 |
| A-PAINT-01 | Aerial, Liquid-Spray                             | Greenhouse-Shading                                | Greenhouse                                   | Paint, Liquid                                                    |
| G-MITI-01  | Ground, Brush-Removal                            | Mesquite, Hackberry, Huisache, Cedar              | Rangeland, Pasture                           |                                                                  |
| G-FENCE-01 | Ground, Tree-Trimming                            | Mesquite, Hackberry, Cedar                        | Fence-Line, Right-of-Way                     |                                                                  |
| G-MACH-01  | Ground, Rock-Removal, Regrading                  | Rocks, Grade                                      | Pasture, Rocky-Ground                        |                                                                  |
| G-BRUSH-01 | Ground, Shredding                                | Grasses, Prickly-Pear                             | Pasture, Rangeland, Fence-Line, Right-of-Way |                                                                  |

### 5.3 Asset Type Facets

| Asset type              | Work                                                      | Equipment                                             |
| ----------------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| Transport Truck         |                                                           | Truck                                                 |
| Transport Trailer       |                                                           | Trailer                                               |
| Skidsteer Vehicle       | Ground, Brush-Removal, Shredding, Rock-Removal, Regrading | Skidsteer                                             |
| Toolcat Vehicle         | Ground, Tree-Trimming, Shredding, Rock-Removal, Regrading | Toolcat                                               |
| Vehicle Tool Attachment | Ground                                                    | Mulcher, Grapple, Brush-Cutter, Tree-Shear, Root-Rake |
| Mapping Drone           | Aerial, Multispectral-Mapping                             | Mapping-Drone, Multispectral-Camera                   |
| Dispensing Drone        | Aerial, Liquid-Spray, Granular-Spread                     | Dispensing-Drone                                      |
| Drone Spray Tank        | Aerial, Liquid-Spray                                      | Spray-Tank                                            |
| Drone Granular Hopper   | Aerial, Granular-Spread                                   | Granular-Hopper                                       |

## 6. Internal Questions

Canonical `Question` instances with `type = 'internal'` used for system-generated telemetry and operational log entries. These are seed data and are referenced by `JobWorkLogEntry.answer.questionId`. The Key is the `Question.prompt` value — for internal questions it serves as both the display value and machine-readable identifier.

| Key (Question.prompt)                    | Answer Type |
| ---------------------------------------- | ----------- |
| telemetry.gps.latitude                   | number      |
| telemetry.gps.longitude                  | number      |
| telemetry.gps.altitude                   | number      |
| telemetry.gps.accuracy                   | number      |
| telemetry.battery.percent                | number      |
| telemetry.battery.voltage                | number      |
| telemetry.environment.temperatureCelsius | number      |
| telemetry.environment.windSpeedMph       | number      |
| telemetry.environment.windDirection      | text        |
| telemetry.environment.humidityPercent    | number      |
| execution.durationSeconds                | number      |
| execution.crewCount                      | number      |
| response.skipped                         | boolean     |
| response.skipReason                      | text        |

_End of Domain Seed Data Document_
