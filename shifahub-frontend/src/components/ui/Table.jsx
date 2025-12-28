// src/components/ui/Table.jsx
import React, { memo } from 'react';

const Table = memo(({ columns, data, onRowClick }) => {
    return (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-sm bg-white">
            <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/50">
                    <tr>
                        {columns.map((col, idx) => (
                            <th 
                                key={idx} 
                                className="px-6 py-5 text-left text-xs font-bold text-gray-500 uppercase tracking-widest"
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-50">
                    {data.length > 0 ? (
                        data.map((row, rowIdx) => (
                            <tr
                                key={rowIdx}
                                onClick={() => onRowClick && onRowClick(row)}
                                className={`transition-colors ${onRowClick ? "hover:bg-primary-50/50 cursor-pointer" : ""}`}
                            >
                                {columns.map((col, colIdx) => (
                                    <td 
                                        key={colIdx} 
                                        className="px-6 py-5 whitespace-nowrap text-sm text-gray-700 font-medium"
                                    >
                                        {col.cell ? col.cell(row) : row[col.accessor]}
                                    </td>
                                ))}
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={columns.length} className="px-6 py-20 text-center text-gray-400 font-medium italic">
                                No data available in this table.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
});

export default Table;