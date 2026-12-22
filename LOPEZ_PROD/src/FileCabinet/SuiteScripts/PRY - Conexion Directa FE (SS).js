/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 *@NAmdConfig /SuiteScripts/configuration_l595.json
 *@NModuleScope Public
 */
define(['N/record', 'N/error', 'N/search', 'L595/utilidades', 'N/runtime', 'N/format', 'N/config', 'N/file', 'N/render', 'N/url', 'N/https', 'N/transaction', 'N/translation'],
    function (record, error, search, utilities, runtime, format, config, file, render, url, https, transaction, translation) {

        const beforeLoad = (context) => {
            const process = 'beforeLoad';
            const { newRecord, form, type, UserEventType } = context;
            const currentScript = runtime.getCurrentScript();
            const isOW = runtime.isFeatureInEffect('SUBSIDIARIES');
            const recId = newRecord.id;
            const recType = newRecord.type;
            const codigoEstadoError = currentScript.getParameter('custscript_l595_conx_dirc_fe_cod_est_err');
            const codigoEstadoSinError = currentScript.getParameter('custscript_l595_conx_dirc_fe_cod_est_srr');
            const estadoAprobado = currentScript.getParameter('custscript_l595_conx_dirc_fe_aprobado');
            const estadoError = currentScript.getParameter('custscript_l595_conx_dirc_fe_error');
            const estadoRechazado = currentScript.getParameter('custscript_l595_conx_dirc_fe_rechazado');
            const estadoCancelado = currentScript.getParameter('custscript_l595_conx_dirc_fe_cancelacion');
            const codEstadoCancelado = currentScript.getParameter('custscript_l595_conx_dirc_fe_cancel_cod');
            try {
                if (type === UserEventType.VIEW) {

                    log.debug(process, `INICIO - beforeLoad - Creación Botón Generar CDC - unidades disponibles: ${currentScript.getRemainingUsage()} - time: ${new Date()} - recId: ${recId} - recType: ${recType}`);

                    const estadoAprobacion = newRecord.getValue({ fieldId: 'approvalstatus' });
                    const incluyeFE = newRecord.getValue({ fieldId: 'custbody_l595_incluye_fe' });
                    const estadoFE = newRecord.getValue({ fieldId: 'custbody_l595_estado_comp_elec' });
                    const cdc = newRecord.getValue({ fieldId: 'custbody_l595_fe_cdc_generado' });
                    const transaccionInterna = newRecord.getValue({ fieldId: 'custbody_l595_trans_interna' })
                    const numeradorManual = newRecord.getValue({ fieldId: 'custbody_l595_numerador_manual' })
                    const statusItemFulfillment = newRecord.getValue({ fieldId: 'statusRef' });
                    const validateItemFullfillment = (recType === 'itemfulfillment' && statusItemFulfillment === 'shipped') ? true : false;

                    const reasons = [];

                    if (!incluyeFE) reasons.push('!incluyeFE (No incluye FE)');
                    if (transaccionInterna == true) reasons.push('transaccionInterna (Transacción interna)');
                    if (numeradorManual == true) reasons.push('numeradorManual (Numerador manual)');
                    if (recType === 'itemfulfillment' && !validateItemFullfillment) {
                        reasons.push(`itemfulfillment && !validateItemFullfillment (status=${statusItemFulfillment})`);
                    }

                    log.debug(process, `Validaciones para mostrar botón Generar CDC - razones: ${reasons.join(' | ')}`);
                    if (reasons.length) {
                        log.error(process,
                            `No se muestra el botón de generar CDC. Razones: ${reasons.join(' | ')}. ` +
                            `Contexto: recType=${recType}, statusItemFulfillment=${statusItemFulfillment}, validateItemFullfillment=${validateItemFullfillment}, ` +
                            `incluyeFE=${incluyeFE}, transaccionInterna=${transaccionInterna}, numeradorManual=${numeradorManual}`
                        );
                        return true;
                    }

                    if ((utilities.isEmpty(estadoAprobacion)) || (!utilities.isEmpty(estadoAprobacion) && (estadoAprobacion != 1 && estadoAprobacion != 3))) {
                        const subsidiary = newRecord.getValue({ fieldId: 'subsidiary' });

                        const infoProveedor = obtenerInfoProveedor(isOW, subsidiary, codigoEstadoError, null, recId, null);
                        log.debug(process, `infoProveedor: ${JSON.stringify(infoProveedor)}`);

                        if (utilities.isEmpty(infoProveedor)) {
                            return logErrorAndReturn(process, 'La transacción no posee Información de Proveedor.', recId, codigoEstadoError);
                        }

                        const { dirArchPDF, empleadoParaEmail, imprimeProvFE, generarCDCauto, idCuenta, username, password, urlService, token } = infoProveedor;
                        log.debug(process, `generarCDCauto: ${JSON.stringify(generarCDCauto)}`);

                        // if (!utilities.isEmpty(generarCDCauto) && (generarCDCauto === true || generarCDCauto === 'T')) {
                        //     log.debug(process, 'No se genera el botón de CDC porque está configurado de manera automática la generación de CDC.');
                        //     return true;
                        // }

                        const docJSON = newRecord.getValue({ fieldId: 'custbody_l595_doc_electronico' });
                        const docType = newRecord.getValue({ fieldId: 'custbody_l595_tipo_comprobante' });
                        const estadoComprobante = newRecord.getValue({ fieldId: 'custbody_l595_estado_comp_elec' });

                        if (utilities.isEmpty(docType)) {
                            return logErrorAndReturn(process, 'La transacción no posee tipo comprobante (tipo comprobante para la facturación electrónica).', recId, codigoEstadoError);
                        }
                        if (utilities.isEmpty(docJSON)) {
                            return logErrorAndReturn(process, 'La transacción no posee asociado el JSON con los datos para generar CDC, proceda a editar la transacción y a guardarla nuevamente para posteriormente generar el CDC.', recId, codigoEstadoError);
                        }

                        const parametros = {
                            codigoEstadoError: codigoEstadoError,
                            codigoEstadoSinError: codigoEstadoSinError,
                            imprimeProvFE: imprimeProvFE,
                            dirArchPDF: dirArchPDF,
                            empleadoParaEmail: empleadoParaEmail,
                            idCuenta: idCuenta,
                            username: username,
                            password: password,
                            urlService: urlService,
                            docJSON: docJSON,
                            token: token,
                            cdc: cdc,
                            estadoCancelado: estadoCancelado,
                            estadoAprobado: estadoAprobado,
                            codEstadoCancelado: codEstadoCancelado
                        };

                        form.addField({
                            id: 'custpage_l595_parametros_boton',
                            type: 'longtext',
                            label: 'Parámetros Botón'
                        }).updateDisplayType({ displayType: 'hidden' }).defaultValue = JSON.stringify(parametros);

                        if (estadoFE == estadoAprobado || estadoFE == estadoCancelado) {
                            return true
                        }
                        try {
                            form.clientScriptModulePath = './PRY - Conexion Directa FE (CL).js';

                            log.debug(process, 'Se generan botones Actualizar/Enviar correctamente.');
                            form.addButton({
                                id: 'custpage_l595_boton_actualizar_json',
                                label: 'Actualizar Documento Electrónico',
                                functionName: `actualizarJSON()`,
                            });
                            form.addButton({
                                id: 'custpage_l595_boton_generar_cdc_conexion_directa',
                                label: 'Enviar Documento Electrónico',
                                functionName: `generarCDC()`
                            });

                        } catch (error) {
                            return logErrorAndReturn(process, `Excepción Agregando Botón a transacción - Generar CDC - NetSuite error: ${error.message}`, recId, codigoEstadoError);
                        }

                    } else {
                        log.debug(process, 'La transacción se encuentra pendiente de aprobación o rechazada.');
                    }
                }
            } catch (error) {
                logErrorAndReturn(process, `Excepción General Agregando Botón - Generar CDC - NetSuite error: ${error.message}`, recId, codigoEstadoError);
            }
        };

        const beforeSubmit = (context) => {
            const process = 'beforeSubmit';
            const { newRecord, type, UserEventType } = context;
            const currentScript = runtime.getCurrentScript();
            const recType = newRecord.type;
            const isOW = runtime.isFeatureInEffect('SUBSIDIARIES');
            const codigoEstadoError = currentScript.getParameter('custscript_l595_conx_dirc_fe_cod_est_err');

            if (type === UserEventType.CREATE || type === UserEventType.COPY || type === UserEventType.EDIT) {
                const subsidiary = newRecord.getValue({ fieldId: 'subsidiary' });

                log.debug(process, `INICIO - beforeSubmit - unidades disponibles: ${currentScript.getRemainingUsage()} - time: ${new Date()} - recType: ${recType}`);

                const numLines = newRecord.getLineCount({ sublistId: 'item' });
                log.debug(process, 'numLines Item: ' + numLines);
                if (numLines > 0) {
                    if (numLines >= 1) {
                        newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_descuento', line: 0, value: '', });
                    }
                    let acumDescuento = 0;



                    let lastNonDiscountItemIndex = 0;

                    for (let i = 1; i < numLines; i++) {
                        // Tomo el itemType
                        let itemtype = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i, });
                        log.debug(process, 'itemtype: ' + itemtype);

                        // Tomo el siguiente itemType para validar
                        let nextItemType = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i + 1, });

                        // Se blanquea el campo de descuento por si es eliminado
                        newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_descuento', line: i, value: '', });

                        // Si es desceunto acumulo
                        if (itemtype == 'Discount') {
                            let precio = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'amount', line: i, });
                            log.debug(process, 'precio: ' + precio);

                            acumDescuento += precio;

                            log.debug(process, 'acumDescuento: ' + acumDescuento);
                        }

                        // Si no es descuento actualizo el indice de seteo
                        if (itemtype != 'Discount') {
                            lastNonDiscountItemIndex = i;
                        } else if (lastNonDiscountItemIndex >= 0 && nextItemType != 'Discount') {
                            newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_descuento', line: lastNonDiscountItemIndex, value: acumDescuento * -1, });
                            acumDescuento = 0;
                        }
                    }

                    // if (recType == 'invoice' || recType == 'creditmemo' || recType == 'salesorder' || recType == 'vendorbill') {
                    //     let taxCodeIds = [];

                    //     for (let i = 0; i < numLines; i++) {
                    //         let taxCodeId = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                    //         let itemtype = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i, });
                    //         if (taxCodeId && !taxCodeIds.includes(taxCodeId) && itemtype != 'Discount') {
                    //             taxCodeIds.push(taxCodeId);
                    //         }
                    //     }

                    //     const formaAfectacionMap = getFormaAfectacionForTaxCodes(taxCodeIds);

                    //     for (let i = 0; i < numLines; i++) {
                    //         let taxCodeId = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                    //         let itemtype = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i, });
                    //         log.debug('taxCodeId', taxCodeId);
                    //         if (taxCodeId && formaAfectacionMap[taxCodeId] && itemtype != 'Discount') {
                    //             log.debug('formaAfectacionMap[taxCodeId]', formaAfectacionMap[taxCodeId]);
                    //             newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_forma_afectacion', line: i, value: formaAfectacionMap[taxCodeId].formaAfectacion || 0 });
                    //             newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: formaAfectacionMap[taxCodeId].proGravadaIVA || 0 });
                    //         } else if (itemtype == 'Discount') {
                    //             newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_forma_afectacion', line: i, value: '' });
                    //             newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: '' });
                    //         }
                    //     }
                    // }
                    // if (recType == 'salesorder') {
                    //     for (let i = 0; i < numLines; i++) {
                    //         let taxrate1 = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'taxrate1', line: i });
                    //         log.debug('taxrate1', taxrate1);
                    //         newRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_tasa_imp_art', line: i, value: taxrate1 });

                    //     }
                    // }
                }
                // const numLinesExp = newRecord.getLineCount({ sublistId: 'expense' });
                // log.debug(process, 'numLines Expense: ' + numLinesExp);
                // if (numLinesExp > 0) {

                //     if (recType == 'vendorbill') {
                //         let taxCodeIds = [];

                //         for (let i = 0; i < numLinesExp; i++) {
                //             let taxCodeId = newRecord.getSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                //             if (taxCodeId && !taxCodeIds.includes(taxCodeId)) {
                //                 taxCodeIds.push(taxCodeId);
                //             }
                //         }

                //         const formaAfectacionMap = getFormaAfectacionForTaxCodes(taxCodeIds);

                //         for (let i = 0; i < numLinesExp; i++) {
                //             let taxCodeId = newRecord.getSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_codigo_impuesto', line: i });

                //             if (taxCodeId && formaAfectacionMap[taxCodeId]) {
                //                 newRecord.setSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_forma_afectacion', line: i, value: formaAfectacionMap[taxCodeId].formaAfectacion || 0 });
                //                 newRecord.setSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: formaAfectacionMap[taxCodeId].proGravadaIVA || 0 });
                //             }
                //         }
                //     }

                // }
                const infoEmpresa = obtenerDatosImpositivosEmpresa(isOW, subsidiary);

                log.debug(process, `infoEmpresa: ${JSON.stringify(infoEmpresa)}`);
                if (infoEmpresa && infoEmpresa.actividadesEconomicas) {
                    newRecord.setValue({ fieldId: 'custbody_l595_actividad_economica', value: JSON.stringify(infoEmpresa.actividadesEconomicas) });
                }

            }
            log.debug(process, 'FIN - beforeSubmit');
        };

        const afterSubmit = (context) => {
            const process = 'afterSubmit';
            const {  type, UserEventType } = context;
            const currentScript = runtime.getCurrentScript();
            const isOW = runtime.isFeatureInEffect('SUBSIDIARIES');

            const newRecord = record.load({ type: context.newRecord.type, id: context.newRecord.id, isDynamic: false });
            const recId = newRecord.id;
            const recType = newRecord.type;
            const codigoEstadoError = currentScript.getParameter('custscript_l595_conx_dirc_fe_cod_est_err');
            const codigoEstadoSinError = currentScript.getParameter('custscript_l595_conx_dirc_fe_cod_est_srr');
            const estadoAprobado = currentScript.getParameter('custscript_l595_conx_dirc_fe_aprobado');
            const estadoCancelado = currentScript.getParameter('custscript_l595_conx_dirc_fe_cancelacion');

            if (type === UserEventType.CREATE || type === UserEventType.COPY || type === UserEventType.EDIT || type === UserEventType.SHIP) {

                const fresh = record.load({ type: recType, id: recId, isDynamic: false });
                const numLines = fresh.getLineCount({ sublistId: 'item' });
                if (recType == 'invoice' || recType == 'creditmemo' || recType == 'salesorder' || recType == 'vendorbill') {
                    let taxCodeIds = [];
                    for (let i = 0; i < numLines; i++) {
                        let taxCodeId = fresh.getSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                        let itemtype = fresh.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i, });
                        if (taxCodeId && !taxCodeIds.includes(taxCodeId) && itemtype != 'Discount') {
                            taxCodeIds.push(taxCodeId);
                        }
                    }
                    log.debug('taxCodeIds', JSON.stringify(taxCodeIds));
                    const formaAfectacionMap = getFormaAfectacionForTaxCodes(taxCodeIds);
                    for (let i = 0; i < numLines; i++) {
                        let taxCodeId = fresh.getSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                        let itemtype = fresh.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i, });
                        log.debug('taxCodeId', taxCodeId);
                        if (taxCodeId && formaAfectacionMap[taxCodeId] && itemtype != 'Discount') {
                            log.debug('formaAfectacionMap[taxCodeId]', formaAfectacionMap[taxCodeId]);
                            fresh.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_forma_afectacion', line: i, value: formaAfectacionMap[taxCodeId].formaAfectacion || 0 });
                            fresh.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: formaAfectacionMap[taxCodeId].proGravadaIVA || 0 });
                        } else if (itemtype == 'Discount') {
                            fresh.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_forma_afectacion', line: i, value: '' });
                            fresh.setSublistValue({ sublistId: 'item', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: '' });
                        }
                    }

                    const numLinesExp = fresh.getLineCount({ sublistId: 'expense' });
                    log.debug(process, 'numLines Expense: ' + numLinesExp);
                    if (numLinesExp > 0) {

                        if (recType == 'vendorbill') {
                            let taxCodeIds = [];

                            for (let i = 0; i < numLinesExp; i++) {
                                let taxCodeId = fresh.getSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_codigo_impuesto', line: i });
                                if (taxCodeId && !taxCodeIds.includes(taxCodeId)) {
                                    taxCodeIds.push(taxCodeId);
                                }
                            }

                            const formaAfectacionMap = getFormaAfectacionForTaxCodes(taxCodeIds);

                            for (let i = 0; i < numLinesExp; i++) {
                                let taxCodeId = fresh.getSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_codigo_impuesto', line: i });

                                if (taxCodeId && formaAfectacionMap[taxCodeId]) {
                                    fresh.setSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_forma_afectacion', line: i, value: formaAfectacionMap[taxCodeId].formaAfectacion || 0 });
                                    fresh.setSublistValue({ sublistId: 'expense', fieldId: 'custcol_l595_proporcion_gravada_iva', line: i, value: formaAfectacionMap[taxCodeId].proGravadaIVA || 0 });
                                }
                            }
                        }

                    }

                    fresh.save({ enableSourcing: false, ignoreMandatoryFields: true });

                }

            }

            if (type === UserEventType.EDIT || type === UserEventType.CREATE || type === UserEventType.SHIP) {

                log.debug(process, `INICIO - afterSubmit - unidades disponibles: ${currentScript.getRemainingUsage()} - time: ${new Date()} - recId: ${recId} - recType: ${recType}`);

                const incluyeFE = newRecord.getValue({ fieldId: 'custbody_l595_incluye_fe' });
                const estadoFE = newRecord.getValue({ fieldId: 'custbody_l595_estado_comp_elec' });
                const transaccionInterna = newRecord.getValue({ fieldId: 'custbody_l595_trans_interna' })
                const numeradorManual = newRecord.getValue({ fieldId: 'custbody_l595_numerador_manual' });
                const statusItemFulfillment = newRecord.getValue({ fieldId: 'statusRef' });

                const validateItemFullfillment = (recType === 'itemfulfillment' && statusItemFulfillment === 'shipped') ? true : false;
                log.debug(process, ` recType: ${recType} y statusItemFulfillment: ${statusItemFulfillment} - validateItemFullfillment: ${validateItemFullfillment}`);

                if (!incluyeFE || estadoFE == estadoAprobado || estadoFE == estadoCancelado || transaccionInterna || numeradorManual ||   (recType === 'itemfulfillment' && !validateItemFullfillment)) {
                    return true
                }
                const docType = newRecord.getValue({ fieldId: 'custbody_l595_tipo_comprobante' });
                const subsidiary = newRecord.getValue({ fieldId: 'subsidiary' });

                const infoProveedor = obtenerInfoProveedor(isOW, subsidiary, codigoEstadoError, null, recId, docType);

                log.debug(process, `infoProveedor: ${JSON.stringify(infoProveedor)}`);

                if (utilities.isEmpty(infoProveedor)) {
                    return logErrorAndReturn(process, 'La transacción no posee Información de Proveedor.', recId, codigoEstadoError);
                }

                const infoEmpresa = obtenerDatosImpositivosEmpresa(isOW, subsidiary, codigoEstadoError, null, recId);

                log.debug(process, `infoEmpresa: ${JSON.stringify(infoEmpresa)}`);

                if (utilities.isEmpty(infoEmpresa)) {
                    return logErrorAndReturn(process, 'La transacción no posee Información de Datos Impositivos de la Empresa.', recId, codigoEstadoError);
                }

                const { directorioArch, idPlantillaJSON, generarCDCauto } = infoProveedor;

                let rendererJSON = render.create();

                let fileJSON = file.load({ id: idPlantillaJSON });

                let templateJSON = fileJSON.getContents();
                rendererJSON.templateContent = templateJSON;

                const fresh = record.load({ type: recType, id: recId, isDynamic: false });
                rendererJSON.addRecord({
                    templateName: 'transaction',
                    record: fresh
                });

                const objDateInject = inject(subsidiary, isOW);
                log.debug({
                    title: 'objDateInject',
                    details: JSON.stringify(objDateInject)
                })

                if (objDateInject.error) {
                    // ! grabar errror y finalizar.
                    grabarError(codigoEstadoError, objDateInject.mensaje, null, recId, null);
                    return;
                }
                if (recType == 'itemfulfillment') {
                    let location = newRecord.getValue({ fieldId: 'custbody_l595_location_transaccion' });
                    if (!utilities.isEmpty(location)) {
                        const infoLocation = obtenerLocation(location, codigoEstadoError, null, recId);
                        rendererJSON.addCustomDataSource({
                            format: render.DataSource.OBJECT,
                            alias: 'location',
                            data: infoLocation
                        });
                    }
                    const infoShippingddressAddress = obtenerShippingAddress(codigoEstadoError, null, recId);
                    rendererJSON.addCustomDataSource({
                        format: render.DataSource.OBJECT,
                        alias: 'shippingddress',
                        data: infoShippingddressAddress
                    });
                }

                const infoBillingAddress = obtenerBillingAddress(codigoEstadoError, null, recId);
                log.debug({
                    title: 'infoBillingAddress',
                    details: JSON.stringify(infoBillingAddress)
                })
                rendererJSON.addCustomDataSource({
                    format: render.DataSource.OBJECT,
                    alias: 'billingAddress',
                    data: infoBillingAddress
                });
                rendererJSON.addCustomDataSource({
                    format: render.DataSource.OBJECT,
                    alias: 'obj_data',
                    data: objDateInject
                });
                rendererJSON.addCustomDataSource({
                    format: render.DataSource.OBJECT,
                    alias: 'info_empresa',
                    data: infoEmpresa
                });
                log.debug(process, 'Fin inject info datasource');

                log.debug({
                    title: 'infoBillingAddress',
                    details: JSON.stringify({ infoBillingAddress, objDateInject, infoEmpresa })
                })
                let stringJSON = rendererJSON.renderAsString(); // transform to string
                log.debug(process, 'stringJSON', JSON.stringify(stringJSON));
                const modifiedJSON = stringJSON.replace(/,(?=\s*\])/g, ' ');

                log.debug(process, 'modifiedJSON: ' + JSON.stringify(modifiedJSON));
                // creating the final JSON file
                const fileObj = file.create({
                    name: `InformacionFE_JSON_ID_Transaction_${recId}_${new Date().toISOString()}.json`,
                    fileType: file.Type.JSON,
                    contents: modifiedJSON,
                    folder: directorioArch,
                });

                const idFileJSON = fileObj.save();


                log.debug(process, 'idFileJSON' + idFileJSON);


                if (!utilities.isEmpty(idFileJSON)) {
                    record.submitFields({
                        type: recType,
                        id: recId,
                        values: { 'custbody_l595_doc_electronico': idFileJSON }
                    });
                }
            //    if (recType === 'itemfulfillment' && !validateItemFullfillment) return true;
                // Autorización automática
                if (generarCDCauto) {
                    const process = 'generarCDCPro';
                    //const currentScript = runtime.getCurrentScript();
                    //log.debug({ title: process, details: `INICIO - Generar CDC (CL) - Unidades disponibles: ${currentScript.getRemainingUsage()} - Time: ${new Date()}` });

                    const { imprimeProvFE, dirArchPDF, empleadoParaEmail, idCuenta, username, password, urlService } = infoProveedor;

                    // Validación de campos requeridoss
                    // if (utilities.isEmpty(docJSON)) {
                    //     const mensaje = 'La transacción no posee asociado el JSON con los datos para generar el CDC. Edite la transacción y guárdela nuevamente para generar el CDC.';
                    //     logErrorYNotificar(process, mensaje, codigoEstadoError, recId);
                    //     return false;
                    // }
                    // if (!utilities.isEmpty(cdc)) {
                    //     const mensaje = 'La transacción ya posee CDC.';
                    //     logErrorYNotificar(process, mensaje, codigoEstadoError, recId);
                    //     return false;
                    // }
                    // log.debug({ title: process, details: `Valores de configuración - imprimeProvFE: ${imprimeProvFE}` });

                    try {                     
                            let response = https.requestRestlet({
                            scriptId: 'customscript_l595_conexion_directa_fe_rl',  // ID del script RESTlet
                            deploymentId: 'customdeploy_l595_conexion_directa_rl', // ID de despliegue del RESTlet
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },       // especificar tipo de contenido
                            body: JSON.stringify({
                                idTransaccion: recId,
                                typeTransaccion: recType,
                                dirArchPDF: dirArchPDF,
                                imprimeProvFE: imprimeProvFE,
                                empleadoParaEmail: empleadoParaEmail,
                                docJSON: idFileJSON,
                                idCuenta: idCuenta,
                                username: username,
                                password: password,
                                urlService: urlService
                            })
                        });
                        log.debug(process, 'response' + JSON.stringify(response));

                        if (utilities.isEmpty(response) || utilities.isEmpty(response.body)) {
                            const mensajeFinal = 'Error obteniendo información de Suitelet generador de CDC - Respuesta vacía.';
                            grabarError(codigoEstadoError, mensajeFinal, null, recId, idFileJSON);
                            return false;
                        }

                        const informacionRespuestaAux = JSON.parse(response.body);

                        log.debug(process, 'Response informacionRespuestaAux: ' + JSON.stringify(informacionRespuestaAux));

                        if (utilities.isEmpty(informacionRespuestaAux)) {
                            const mensajeFinal = 'Error obteniendo información de Suitelet generador de CDC - Respuesta body: nula/vacía'
                            grabarError(codigoEstadoError, mensajeFinal, null, recId, idFileJSON);
                            return false;
                        } else if (!informacionRespuestaAux.success) {
                            var mensajeFinal = 'Error en el proceso de generación del CDC - Detalles: ' + informacionRespuestaAux.message
                            log.error(process, mensajeFinal);
                            grabarError(codigoEstadoError, mensajeFinal, null, recId, idFileJSON);

                        }

                        const values = {};
                        addIfHasValue(values, 'custbody_l595_fe_cdc_generado', informacionRespuestaAux.CDC);
                        addIfHasValue(values, 'custbody_l595_estado_comp_elec', informacionRespuestaAux.estadoTransaction);
                        // QR
                        addIfHasValue(values, 'custbody_l595_fe_qr_generado', informacionRespuestaAux.QR);
                        addIfHasValue(values, 'custbody_l595_fe_qr_generado_url', informacionRespuestaAux.QR);
                        // XML
                        addIfHasValue(values, 'custbody_l595_fe_xml_generado', informacionRespuestaAux.XML);
                        // FECHA (validación de fecha)
                        if (informacionRespuestaAux.FECHA) {
                            const dt = new Date(informacionRespuestaAux.FECHA);
                            if (!isNaN(dt.getTime())) {
                                values.custbody_l595_fe_fecha_cdc_generado = dt;
                            }
                        }

                        addIfHasValue(values, 'custbody_l595_fe_pdf_generado', informacionRespuestaAux.IDPDF);
                        // BULK ID
                        addIfHasValue(values, 'custbody_l595_fe_bulk_id', informacionRespuestaAux.bulkId);
                        addIfHasValue(values, 'custbody_l595_comprobante_id_fe', informacionRespuestaAux.comprobanteID);

                        const keys = Object.keys(values);
                        log.debug('valores a setear', keys);
                        if (keys.length > 0) {
                            log.debug('valores a setear', keys);
                            record.submitFields({
                                type: recType,
                                id: recId,
                                values,
                                options: {
                                    enablesourcing: false,
                                    ignoreMandatoryFields: true
                                }
                            });
                        }

                        // Comprobar si la transacción fue rechazada o tiene un estado no válido
                        if (informacionRespuestaAux.estadoCodFE != '0260') {
                            const mensajeFinal = `Error en el proceso de generación de CDC - Detalles: ${informacionRespuestaAux.estadoCodFE} - ${informacionRespuestaAux.message}`;
                            grabarError(codigoEstadoError, mensajeFinal, null, recId, idFileJSON);
                        } else if (informacionRespuestaAux.estadoCodFE == '0260') {
                            const mensajeFinal = `Se ha generado correctamente el CDC para la transacción. Número de CDC: ${informacionRespuestaAux.CDC}.`;
                            grabarError(codigoEstadoSinError, mensajeFinal, null, recId, idFileJSON);
                        }

                    } catch (error) {
                        const mensajeFinal = `Excepción inesperada en generarCDCPro - Detalles: ${error.message}`;
                        log.error(process, mensajeFinal, codigoEstadoError, recId);
                    }

                    log.debug({
                        title: process,
                        details: `FIN - Generar Folio Automático(CL) - Unidades disponibles: ${currentScript.getRemainingUsage()} - Time: ${new Date()}`
                    });

                }
            }

        }

        const inject = (subsidiary, isOW) => {
            const objInjection = { error: false, mensaje: '', supplier: {} };

            // Obtener los datos de la subsidiaria o empresa principal
            const data = (isOW === true || isOW === 'T') ? obtenerDatosSubsidiaria(subsidiary) : obtenerDatosEmpresaPrincipal();
            // Validar campos requeridos
            const camposRequeridos = {
                address: 'La dirección está vacía y es requerida.',
                address1: 'La dirección 1 está vacía y es requerida.',
                address2: 'La dirección 2 está vacía y es requerida.',
                custrecord_l595_num_casa: 'El número de casa está vacío y es requerida.',
                custrecord_l595_cod_ciudad: 'El código de ciudad esta vacío y es requerido',
                telefono: 'El teléfono está vacío y es requerido.',
                taxidnum: 'El RUC está vacío y es requerido.',
                email: 'El Email está vacío y es requerido.',
                legalname: 'El campo Legal Name está vacío y es requerido.'
            };

            for (const [campo, mensaje] of Object.entries(camposRequeridos)) {
                if (utilities.isEmpty(data[campo])) {
                    objInjection.mensaje += `${mensaje} Revise la configuración de la empresa o subsidiaria.\n`;
                    objInjection.error = true;
                }
            }

            if (objInjection.error) return objInjection;

            // Asignar datos al objeto `supplier`
            objInjection.supplier = {
                address: data.address,
                address1: data.address1,
                address2: data.address2,
                custrecord_l595_num_casa: data.custrecord_l595_num_casa,
                custrecord_l595_cod_ciudad: data.custrecord_l595_cod_ciudad,
                telefono: data.telefono,
                taxidnum: data.taxidnum,
                email: data.email,
                legalname: data.legalname
            };

            log.debug('inject', 'obj_injection: ' + JSON.stringify(objInjection));
            return objInjection;
        };

        const obtenerDatosImpositivosEmpresa = (isOW, subsidiary, codigoEstadoError, refLog, refTransaccion) => {
            const process = 'obtenerDatosImpositivosEmpresa';
            let filtros = [];

            if (isOW === true || isOW === 'T') {
                filtros.push({
                    name: 'custrecord_l595_dat_imp_emp_subsidiaria',
                    operator: 'ANYOF',
                    values: subsidiary
                });
            }

            const objResultSet = utilities.searchSavedPro('customsearch_l595_datos_imp_empresa_fe', filtros);
            const { result: resultSet, search: resultSearch } = objResultSet.objRsponseFunction;

            let infoDatosImpositivosEmpresa = null;

            if (objResultSet.error) {
                const mensaje = `Error Consultando searchSavedPro - customsearch_l595_datos_imp_empresa_fe - Detalles del Error: ${objResultSet.descripcion}`;
                log.error({ title: process, details: `Error: ${mensaje} ` });
                if (refTransaccion) {
                    grabarError(codigoEstadoError, mensaje, refLog, refTransaccion, null);
                }
            } else if (!utilities.isEmpty(resultSet) && resultSet.length > 0) {

                infoDatosImpositivosEmpresa = {
                    nroDocumento: resultSet[0].getValue({ name: resultSearch.columns[0] }),
                    tipoContribuyente: resultSet[0].getValue({ name: resultSearch.columns[1] }),
                    nombreEmpresa: resultSet[0].getValue({ name: resultSearch.columns[2] }),
                    actividadesEconomicas: []
                };

                resultSet.forEach(result => {
                    infoDatosImpositivosEmpresa.actividadesEconomicas.push({
                        nombre: result.getValue({ name: resultSearch.columns[3] }),
                        codigo: result.getValue({ name: resultSearch.columns[4] })
                    });
                });
            }

            return infoDatosImpositivosEmpresa;
        };

        const obtenerLocation = (location, codigoEstadoError, refLog, refTransaccion) => {
            const process = 'obtenerLocation';
            let filtros = [];

            filtros.push({
                name: 'internalid',
                operator: 'ANYOF',
                values: location
            });

            const objResultSet = utilities.searchSavedPro('customsearch_l595_loc_nota_remision_fe', filtros);
            const { result: resultSet, search: resultSearch } = objResultSet.objRsponseFunction;

            if (objResultSet.error) {
                const mensaje = `Error Consultando searchSavedPro - customsearch_l595_loc_nota_remision_fe - Detalles del Error: ${objResultSet.descripcion}`;
                log.error({ title: process, details: `Error: ${mensaje} ` });
                grabarError(codigoEstadoError, mensaje, refLog, refTransaccion, null);
                return null;
            }

            if (!utilities.isEmpty(resultSet) && resultSet.length > 0) {
                const datos = {
                    address: resultSet[0].getValue({ name: resultSearch.columns[0] }).replace(/[\r\n]+/g, ' ').trim(),
                    numeroCasa: resultSet[0].getValue({ name: resultSearch.columns[1] }),
                    address1: resultSet[0].getValue({ name: resultSearch.columns[2] }),
                    address2: resultSet[0].getValue({ name: resultSearch.columns[3] }),
                    codigoPais: resultSet[0].getValue({ name: resultSearch.columns[4] })
                };

                log.audit({ title: process, details: `Location obtenido: ${JSON.stringify(datos)}` });
                return datos;
            } else {
                log.audit({ title: process, details: 'No se encontraron resultados para los filtros aplicados.' });
                return null;
            }
        };

        const obtenerBillingAddress = (codigoEstadoError, refLog, refTransaccion) => {
            const process = 'obtenerBillingAddress';
            let filtros = [];

            filtros.push({
                name: 'internalid',
                operator: 'ANYOF',
                values: refTransaccion
            });

            const objResultSet = utilities.searchSavedPro('customsearch_l595_billing_address_fe', filtros);
            const { result: resultSet, search: resultSearch } = objResultSet.objRsponseFunction;

            if (objResultSet.error) {
                const mensaje = `Error Consultando searchSavedPro - customsearch_l595_billing_address_fe - Detalles del Error: ${objResultSet.descripcion}`;
                log.error({ title: process, details: `Error: ${mensaje} ` });
                grabarError(codigoEstadoError, mensaje, refLog, refTransaccion, null);
                return null;
            }

            if (!utilities.isEmpty(resultSet) && resultSet.length > 0) {
                const datos = {
                    pais: resultSet[0].getText({ name: resultSearch.columns[0] }),
                    codigoPais: resultSet[0].getValue({ name: resultSearch.columns[1] }),
                    codigoCiudad: resultSet[0].getValue({ name: resultSearch.columns[2] }),
                    direccion: resultSet[0].getValue({ name: resultSearch.columns[3] }),
                };

                log.audit({ title: process, details: `BillingAddress obtenido: ${JSON.stringify(datos)}` });
                return datos;
            } else {
                log.audit({ title: process, details: 'No se encontraron resultados para los filtros aplicados.' });
                return null;
            }
        };

        const obtenerShippingAddress = (codigoEstadoError, refLog, refTransaccion) => {
            const process = 'obtenerShippingAddress';
            let filtros = [];

            filtros.push({
                name: 'internalid',
                operator: 'ANYOF',
                values: refTransaccion
            });

            const objResultSet = utilities.searchSavedPro('customsearch_l595_shipping_address_fe', filtros);
            const { result: resultSet, search: resultSearch } = objResultSet.objRsponseFunction;

            if (objResultSet.error) {
                const mensaje = `Error Consultando searchSavedPro - customsearch_l595_shipping_address_fe - Detalles del Error: ${objResultSet.descripcion}`;
                log.error({ title: process, details: `Error: ${mensaje} ` });
                grabarError(codigoEstadoError, mensaje, refLog, refTransaccion, null);
                return null;
            }

            if (!utilities.isEmpty(resultSet) && resultSet.length > 0) {
                const datos = {
                    pais: resultSet[0].getText({ name: resultSearch.columns[0] }),
                    codigoPais: resultSet[0].getValue({ name: resultSearch.columns[1] })
                };

                log.audit({ title: process, details: `ShippingAddress obtenido: ${JSON.stringify(datos)}` });
                return datos;
            } else {
                log.audit({ title: process, details: 'No se encontraron resultados para los filtros aplicados.' });
                return null;
            }
        };

        const obtenerDatosSubsidiaria = (subsidiary) => {
            const fields = ['address.custrecord_l595_num_casa', 'address.custrecord_l595_cod_ciudad', 'address.address', 'address.address1', 'address.address2', 'custrecord_l595_telefono', 'email', 'legalname', 'custrecord_l595_nro_ident_fiscal'];
            const recSubsi = search.lookupFields({
                type: search.Type.SUBSIDIARY,
                id: subsidiary,
                columns: fields
            });
            return {
                address: recSubsi['address.address'].replace(/[\r\n]+/g, ' ').trim(),
                address1: recSubsi['address.address1'],
                address2: recSubsi['address.address2'],
                custrecord_l595_num_casa: recSubsi['address.custrecord_l595_num_casa'],
                custrecord_l595_cod_ciudad: recSubsi['address.custrecord_l595_cod_ciudad'],
                telefono: recSubsi['custrecord_l595_telefono'],
                email: recSubsi['email'],
                legalname: recSubsi['legalname'],
                taxidnum: recSubsi['custrecord_l595_nro_ident_fiscal']
            };
        };

        // Función para obtener datos de la empresa principal
        const obtenerDatosEmpresaPrincipal = () => {
            const configCompany = config.load({ type: config.Type.COMPANY_INFORMATION });
            const addressCompany = configCompany.getSubrecord({ fieldId: 'mainaddress' });
            return {
                address: addressCompany.getText('addr1') + ' ' + addressCompany.getText('addr2'),
                address1: addressCompany.getText('addr1'),
                address2: addressCompany.getText('addr2'),
                custrecord_l595_num_casa: addressCompany['custrecord_l595_num_casa'],
                custrecord_l595_cod_ciudad: addressCompany['custrecord_l595_cod_ciudad'],
                telefono: configCompany.getText('custrecord_l595_telefono'),
                email: configCompany.getText('email'),
                legalname: configCompany.getText('legalname'),
                taxidnum: configCompany.getText('employerid')
            };
        };


        const logErrorAndReturn = (process, mensaje, recId, codigoEstadoError) => {
            log.error({ title: process, details: `Error: ${mensaje} ` });
            grabarError(codigoEstadoError, mensaje, null, recId, null);
            return true;
        };


        const obtenerInfoProveedor = (isOW, subsidiary, codigoEstadoError, refLog, refTransaccion, docType) => {
            const process = 'obtenerInfoProveedor'
            let filtros = [];

            if (isOW === true || isOW === 'T') {
                filtros.push({
                    name: 'custrecord_l595_conf_prov_fe_subsidiaria',
                    operator: 'ANYOF',
                    values: subsidiary
                });
            }

            if (!utilities.isEmpty(docType)) {
                filtros.push({
                    name: 'custrecord_l595_plant_doc_elec_tipo_comp',
                    join: 'custrecord_l595_plant_doc_elec_conf_prov',
                    operator: 'ANYOF',
                    values: docType
                });
            }

            const objResultSet = utilities.searchSavedPro('customsearch_l595_config_proveedor_fe', filtros);
            const { result: resultSet, search: resultSearch } = objResultSet.objRsponseFunction;

            let infoProveedor = null;

            if (objResultSet.error) {
                const mensaje = `Error Consultando searchSavedPro - customsearch_l595_config_proveedor_fe - Detalles del Error: ${objResultSet.descripcion}`;
                log.error({ title: process, details: `Error: ${mensaje} ` });
                grabarError(codigoEstadoError, mensaje, refLog, refTransaccion, null);
            } else if ((!utilities.isEmpty(resultSet)) && (resultSet.length > 0)) {
                infoProveedor = {
                    directorioArch: resultSet[0].getValue({ name: resultSearch.columns[4] }),
                    username: resultSet[0].getValue({ name: resultSearch.columns[5] }),
                    password: resultSet[0].getValue({ name: resultSearch.columns[6] }),
                    urlService: resultSet[0].getValue({ name: resultSearch.columns[7] }),
                    idPlantillaJSON: resultSet[0].getValue({ name: resultSearch.columns[9] }),
                    empleadoParaEmail: resultSet[0].getValue({ name: resultSearch.columns[10] }),
                    imprimeProvFE: resultSet[0].getValue({ name: resultSearch.columns[11] }),
                    dirArchPDF: resultSet[0].getValue({ name: resultSearch.columns[12] }),
                    idCuenta: resultSet[0].getValue({ name: resultSearch.columns[13] }),
                    generarCDCauto: resultSet[0].getValue({ name: resultSearch.columns[14] }),
                    token: resultSet[0].getValue({ name: resultSearch.columns[15] })
                }
            }

            return infoProveedor;
        }

        const grabarError = (codigoEstado, detalleMensaje, refLog, refTransaccion, idJSONFE) => {
            const proceso = 'grabarError';
            log.debug(proceso, `INICIO PROCESO - grabarError - parámetros - codigoEstado: ${codigoEstado} - detalleMensaje: ${detalleMensaje} - refLog: ${refLog} - refTransaccion: ${refTransaccion} - idJSONFE: ${idJSONFE}`);

            try {
                if (utilities.isEmpty(refLog)) {
                    const recordLog = record.create({ type: 'customrecord_l595_traza_audit_fe', isDynamic: true });
                    const fechaActual = format.parse({
                        value: new Date(),
                        type: format.Type.DATE,
                        timezone: format.Timezone.AMERICA_ASUNCION
                    });

                    recordLog.setValue({ fieldId: 'custrecord_l595_traza_audit_fe_fecha', value: fechaActual });

                    if (!utilities.isEmpty(codigoEstado)) {
                        recordLog.setValue({ fieldId: 'custrecord_l595_traza_audit_fe_estado', value: codigoEstado });
                    }

                    const subL = 'recmachcustrecord_l595_traza_audit_fe_det_trz';
                    recordLog.selectNewLine({ sublistId: subL });
                    recordLog.setCurrentSublistValue({ sublistId: subL, fieldId: 'custrecord_l595_traza_audit_fe_det_fch', value: fechaActual });

                    const detalles = {
                        'custrecord_l595_traza_audit_fe_det_msj': detalleMensaje,
                        'custrecord_l595_traza_audit_fe_det_ref': refTransaccion,
                        'custrecord_l595_traza_audit_fe_det_doc': idJSONFE
                    };

                    for (const fieldId in detalles) {
                        if (!utilities.isEmpty(detalles[fieldId])) {
                            recordLog.setCurrentSublistValue({ sublistId: subL, fieldId: fieldId, value: detalles[fieldId] });
                        }
                    }

                    recordLog.commitLine({ sublistId: subL });
                    recordLog.save();
                }

                log.debug(proceso, `id log FE: ${refLog}`);

            } catch (error) {
                log.error(proceso, `Excepción Grabando Log de Proceso de Factura Electrónica - Excepción: ${error.message}`);
            }

            log.debug(proceso, 'FIN PROCESO - grabarError.');
        };

        const getFormaAfectacionForTaxCodes = (taxCodeIds) => {
            let formaAfectacionMap = {};

            log.debug({
                title: 'taxCodeIds',
                details: JSON.stringify(taxCodeIds)
            })

            if (taxCodeIds.length == 0) {
                return
            }
            const taxCodeSearch = search.create({
                type: 'salestaxitem',
                filters: [
                    ['internalid', 'anyof', taxCodeIds]
                ],
                columns: [
                    'internalid',
                    'custrecord_l595_cod_forma_afectacion',
                    'custrecord_l595_proporcion_gravada_iva'
                ]
            });

            const searchResult = taxCodeSearch.run().getRange({ start: 0, end: 1000 });

            searchResult.forEach((result) => {
                let taxCodeId = result.getValue({ name: 'internalid' });
                let formaAfectacion = result.getValue({ name: 'custrecord_l595_cod_forma_afectacion' });
                let proGravadaIVA = result.getValue({ name: 'custrecord_l595_proporcion_gravada_iva' });

                // Guardar ambos valores en un objeto para cada taxCodeId
                formaAfectacionMap[taxCodeId] = {
                    formaAfectacion: formaAfectacion,
                    proGravadaIVA: proGravadaIVA
                };
            });

            log.debug('getFormaAfectacionForTaxCodes', JSON.stringify(getFormaAfectacionForTaxCodes))
            return formaAfectacionMap;
        };

        function addIfHasValue(values, fieldId, value) {
            if (value === null || value === undefined) return;
            if (typeof value === 'string' && value.trim() === '') return;
            values[fieldId] = value;
        }

        return {
            beforeLoad: beforeLoad,
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };
    }
);