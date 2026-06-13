const Form = require('../models/Form');
const Submission = require('../models/Submission');
const TravelChangeRequest = require('../models/TravelChangeRequest');
const ExcelJS = require('exceljs');

// @desc    Export form submissions to Excel
// @route   GET /api/export/forms/:formId/excel
// @access  Private (Admin or Chair)
const exportFormToExcel = async (req, res) => {
    try {
        const { formId } = req.params;

        // Verify form exists and permissions
        const form = await Form.findById(formId);
        if (!form) {
            return res.status(404).json({ message: 'Form not found' });
        }

        if (req.user.role === 'CHAIR') {
            const chairConfs = (req.user.conferenceIds || []).map(id => id.toString());
            if (req.user.conferenceId) chairConfs.push(req.user.conferenceId.toString());
            if (!chairConfs.includes(form.conferenceId.toString())) {
                return res.status(403).json({ message: 'Not authorized for this conference' });
            }
        }

        // Get submissions
        const submissions = await Submission.find({ formId }).populate('userId', 'email name');

        // For travel plan forms, fetch all change requests
        let changeRequestMap = {};
        const isTravelPlan = form.isTravelPlanForm && form.travelPlanFieldMapping;
        if (isTravelPlan) {
            const changeRequests = await TravelChangeRequest.find({ formId, status: 'PENDING' });
            changeRequests.forEach(cr => {
                changeRequestMap[cr.submissionId.toString()] = cr;
            });
        }

        // Initialize Excel Workbook and Worksheet
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Submissions');

        // Dynamically build columns based on form questions + standard metadata
        const columns = [
            { header: 'Submission Date', key: 'submittedAt', width: 20 },
            { header: 'User Email', key: 'email', width: 30 }
        ];

        // Add dynamically generated question columns
        form.questions.forEach(q => {
            columns.push({ header: q.label, key: q.id, width: 25 });
        });

        // Add travel plan date columns if applicable
        if (isTravelPlan) {
            columns.push({ header: 'Final Arrival', key: '_finalArrival', width: 20 });
            columns.push({ header: 'Final Departure', key: '_finalDeparture', width: 20 });
            columns.push({ header: 'Proposed Arrival', key: '_proposedArrival', width: 20 });
            columns.push({ header: 'Proposed Departure', key: '_proposedDeparture', width: 20 });
        }

        worksheet.columns = columns;

        // Apply styles to headers
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE5E7EB' } // Tailwind Gray-200
        };

        // Add Data Rows
        const baseUrl = (process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5001}`).replace(/\/+$/, '');

        submissions.forEach(sub => {
            const rowData = {
                submittedAt: sub.createdAt.toLocaleString(),
                email: sub.userId ? sub.userId.email : 'Unknown'
            };

            // Track file upload cells to add hyperlinks after row is added
            const fileLinks = [];

            // Map each question's answer
            form.questions.forEach(q => {
                let answer = sub.answers.get(q.id);
                if (Array.isArray(answer)) {
                    answer = answer.join(', ');
                }

                if (q.type === 'file_upload' && answer) {
                    let url;
                    if (!answer.startsWith('http')) {
                        const filePath = answer.startsWith('/') ? answer : `/uploads/${answer}`;
                        url = `${baseUrl}${filePath}`;
                    } else {
                        url = answer;
                    }
                    rowData[q.id] = 'View File';
                    fileLinks.push({ key: q.id, url });
                } else {
                    rowData[q.id] = answer || '';
                }
            });

            // Add travel plan date columns
            if (isTravelPlan) {
                const arrivalQId = form.travelPlanFieldMapping.arrivalDate;
                const departureQId = form.travelPlanFieldMapping.departureDate;

                rowData['_finalArrival'] = sub.answers.get(arrivalQId) || '';
                rowData['_finalDeparture'] = sub.answers.get(departureQId) || '';

                const pendingCR = changeRequestMap[sub._id.toString()];
                if (pendingCR) {
                    const proposedAnswers = pendingCR.proposedAnswers instanceof Map
                        ? pendingCR.proposedAnswers
                        : new Map(Object.entries(pendingCR.proposedAnswers || {}));
                    rowData['_proposedArrival'] = proposedAnswers.get(arrivalQId) || '';
                    rowData['_proposedDeparture'] = proposedAnswers.get(departureQId) || '';
                } else {
                    rowData['_proposedArrival'] = rowData['_finalArrival'];
                    rowData['_proposedDeparture'] = rowData['_finalDeparture'];
                }
            }

            const row = worksheet.addRow(rowData);

            // Apply hyperlinks to file upload cells
            fileLinks.forEach(({ key, url }) => {
                const cell = row.getCell(key);
                cell.value = { text: 'View File', hyperlink: url };
                cell.font = { color: { argb: 'FF0000FF' }, underline: true };
            });
        });

        // Set Headers for Download
        const originalFilename = `${form.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.xlsx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${originalFilename}"`);

        // Write directly to response stream
        await workbook.xlsx.write(res);
        res.end();

    } catch (error) {
        console.error('Export Error:', error);
        res.status(500).json({ message: 'Failed to generate Excel file' });
    }
};

module.exports = { exportFormToExcel };
