/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * Task          Date                Author                                         Remarks
 * GD-1899       19 Mayo 2025      Jose Borja <jose.borja@tekiio.com.co>         migracion de script Seteo de taxcodes
*/
define(["N/record",],

    function (record) {

        function afterSubmit(context) {
            const FN = "afterSubmit";
            try {
                var eventType = context.type;
                log.debug(FN, `eventType: ${eventType}}`);
                if (context.type != context.UserEventType.DELETE) {
                    log.debug(FN, `id: ${context.newRecord.id} / type: ${context.newRecord.type}`);

                    const objRecord = record.load({
                        type: context.newRecord.type,
                        id: context.newRecord.id,
                    });

                    const taxDetailsQuantity = objRecord.getLineCount({
                        sublistId: "taxdetails"
                    });
                    const arrayTaxDetails = [];
                    const arrayTaxCodes = [];

                    for (let i = 0; i < taxDetailsQuantity; i++) {
                        const infoTaxDetail = {};
                        infoTaxDetail.taxDetailReference = objRecord.getSublistValue("taxdetails", "taxdetailsreference", i);
                        infoTaxDetail.taxCode = objRecord.getSublistValue("taxdetails", "taxcode", i);
                        infoTaxDetail.taxRate = objRecord.getSublistValue("taxdetails", "taxrate", i);
                        arrayTaxCodes.push(infoTaxDetail.taxCode);
                        arrayTaxDetails.push(infoTaxDetail);
                    }
                    log.debug(FN, `arrayTaxDetails: ${JSON.stringify(arrayTaxDetails)}`);
                    log.debug(FN, `arrayTaxCodes: ${JSON.stringify(arrayTaxCodes)}`);
                    setearColumnasConTaxDetails("item", objRecord, arrayTaxDetails, taxDetailsQuantity);
                    setearColumnasConTaxDetails("expense", objRecord, arrayTaxDetails, taxDetailsQuantity);
                    desaplicarYAplicarNC(context.newRecord.type, objRecord);

                    const idRec = objRecord.save();
                    log.debug(FN, `id interno: ${idRec} / type: ${context.newRecord.type}`);
                }



            } catch (e) {
                log.error({
                    title: FN,
                    details: `Error NetSuite Excepcion - detalles: ${e.message}`
                })
                throw { message: `${FN} - ${e.message || `Unexpected error`}` };
            }
        }
        // ! NO ELIMINAR FUNCION
        function beforeSubmit(context) {
            const FN = "beforeSubmit";
            try {


            } catch (e) {
                log.error({
                    title: FN,
                    details: `Error NetSuite Excepcion - detalles: ${e.message}`
                });
                throw new Error(`${FN} - ${e.message || 'Unexpected error'}`);
            }
        }

        /**
        * 
        * @param {"item" | "expense"} tipoLista 
        * @param {*} objRecord 
        * @param {*} arrayTaxDetails 
        */
        function setearColumnasConTaxDetails(tipoLista, objRecord, arrayTaxDetails, taxDetailsQuantity) {
            const FN = "setearColumnasConTaxDetails";
            // Obtencion de taxCodes por items
            if (arrayTaxDetails.length > 0) {
                const listaQuantity = objRecord.getLineCount({
                    sublistId: tipoLista
                });

                log.debug(FN, `${tipoLista} Quantity: ${listaQuantity} / taxDetailsQuantity: ${taxDetailsQuantity}`);

                for (let i = 0; i < listaQuantity; i++) {
                    const taxDetailReferenceItem = objRecord.getSublistValue(tipoLista, "taxdetailsreference", i);
                    const itemInGroup = objRecord.getSublistValue(tipoLista, "ingroup", i);
                    const taxCodeItemResult = arrayTaxDetails.filter(obj => { return (obj.taxDetailReference == taxDetailReferenceItem); });
                    const itemType = objRecord.getSublistValue(tipoLista, "itemtype", i);

                    log.debug(FN, `line nro: ${i} / taxCodeItemResult: ${JSON.stringify(taxCodeItemResult)} / itemType: ${itemType} / itemInGroup: ${itemInGroup}`);

                    if (!isEmpty(taxCodeItemResult) && taxCodeItemResult.length > 0) {
                        objRecord.setSublistValue(tipoLista, "custcol_l595_codigo_impuesto", i, taxCodeItemResult[0].taxCode);
                        objRecord.setSublistValue(tipoLista, "custcol_l595_tasa_imp_art", i, taxCodeItemResult[0].taxRate);
                        if (!isEmpty(itemInGroup) && (itemInGroup == "T" || itemInGroup == true)) {
                            const beforeLine = i - 1;
                            const itemTypeItemBefore = objRecord.getSublistValue(tipoLista, "itemtype", beforeLine);
                            log.debug(FN, `beforeLine: ${beforeLine} / itemTypeItemBefore: ${itemTypeItemBefore}`);
                            if (itemTypeItemBefore == "Group") {
                                objRecord.setSublistValue(tipoLista, "custcol_l595_codigo_impuesto", beforeLine, taxCodeItemResult[0].taxCode);
                                objRecord.setSublistValue(tipoLista, "custcol_l595_tasa_imp_art", beforeLine, taxCodeItemResult[0].taxRate);
                            }
                        }
                    } else if (itemType == "Discount" && i > 0) {
                        // Verificacion de si es mayor a la primera posicion para verificar si es descuento.
                        // Esto se realiza porque el descuento no se refleja en el tax details.
                        const taxCodeLineItemBefore = objRecord.getSublistValue(tipoLista, "custcol_l595_codigo_impuesto", i - 1);
                        const taxRateLineItemBefore = objRecord.getSublistValue(tipoLista, "custcol_l595_tasa_imp_art", i - 1);
                        objRecord.setSublistValue(tipoLista, "custcol_l595_codigo_impuesto", i, taxCodeLineItemBefore);
                        objRecord.setSublistValue(tipoLista, "custcol_l595_tasa_imp_art", i, taxRateLineItemBefore);

                    } else {
                        log.error(FN, `No se encuentra resultado de tax reference y tax code en la linea de articulos nro: ${i} / taxDetailsReference: ${taxDetailReferenceItem}, verifique por favor.`);
                    }
                }

                for (let i = 0; i < listaQuantity; i++) {
                    log.debug(FN, `indice: ${i} / codigo impuesto: ${objRecord.getSublistValue(tipoLista, "custcol_l595_codigo_impuesto", i)} / tasa: ${objRecord.getSublistValue(tipoLista, "custcol_l595_tasa_imp_art", i)}`);
                }
            } else {
                log.error(FN, `No se encuentra resultado de tax details en la transaccion, verifique por favor.`);
            }

        }

        function isEmpty(val) {
            return val === "" || val === undefined || val === "undefined" || val === null || val === "null" || (val.length === 0) || (typeof val == "object" && Object.keys(val).length === 0);
        }

        function desaplicarYAplicarNC(recType, objRecord) {
            const FN = "desaplicarYAplicarNC";
            try {
                const idTransApply = [];
                if (recType == "creditmemo" || recType == "vendorcredit") {
                    const cantidadItems = objRecord.getLineCount({ sublistId: "apply" });
                    for (let j = 0; j < cantidadItems; j++) {
                        const aplicado = objRecord.getSublistValue({ sublistId: "apply", fieldId: "apply", line: j });
                        if (aplicado == "T" || aplicado == true) {
                            const internalIdLine = objRecord.getSublistValue({ sublistId: "apply", fieldId: "internalid", line: j });
                            idTransApply.push({
                                internalId: internalIdLine,
                                line: j
                            });
                            objRecord.setSublistValue({ sublistId: "apply", fieldId: "apply", line: j, value: false });
                        }
                    }
                    log.debug("desaplicarYAplicarNC", "LINE 153 - idTransApply: " + JSON.stringify(idTransApply));
                    if (idTransApply && idTransApply.length > 0) {
                        for (let j = 0; j < idTransApply.length; j++) {
                            log.debug("desaplicarYAplicarNC", "LINE 156 - INVOICE DATA APPLIED (T): " + idTransApply[j].internalId);
                            objRecord.setSublistValue({ sublistId: "apply", fieldId: "apply", line: idTransApply[j].line, value: true });
                        }
                    }
                }
            } catch (e) {
                log.error({
                    title: FN,
                    details: `Error NetSuite Excepcion - detalles: ${e.message}`
                })
                throw { message: `${FN} - ${e.message || `Unexpected error`}` };
            }
        }

        return {
            afterSubmit: afterSubmit,
            beforeSubmit: beforeSubmit
        }
    }
)