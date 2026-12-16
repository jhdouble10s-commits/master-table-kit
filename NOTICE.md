# Attribution

ColumnSearch and the query evaluator were extracted and adapted from the author's SOCP_DATA application. This repository contains the reusable table and filter code only, with synthetic demo data and no application backend.

The table uses AG Grid Community and AG Grid React as external peer dependencies. Their code is not bundled into this library; their copyright notices and licenses remain in their distributions. React and React DOM are also external peer dependencies. No AG Grid Enterprise features are required.

The filter rule shape follows the familiar field/operator/value and AND/OR-group convention. This package does not depend on react-querybuilder.

RowSourceTable adapts the MIT-licensed Studio Admin table, including its header measurement, sorting motion, link handling and spreadsheet export. Original copyright notices are retained in LICENSE. write-excel-file (MIT) is loaded on demand for XLSX export. Dependencies are distributed separately.
