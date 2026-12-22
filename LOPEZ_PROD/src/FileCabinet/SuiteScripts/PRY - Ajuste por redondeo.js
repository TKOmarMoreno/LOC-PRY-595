/**
 *@NApiVersion 2.1
*@NAmdConfig /SuiteScripts/configuration_l595.json
*@NScriptType UserEventScript
*@NModuleScope Public
*
*/
define(
    [
        "N/currentRecord", "N/record", "L595/utilidades", "N/runtime", "N/format", "N/url", "N/https", "N/search"
    ],
    function (currentRecord, record, utilidades, runtime, format, url, https, search) {
        /* global define log */
        // eslint-disable-next-line no-var
        var proceso = "sin proceso";


        function beforeSubmit(scriptContext) {
            const FN = "beforeSubmit";
            proceso = "beforeSubmit";
            log.audit(proceso, "inicio");
            try {
                /* if (scriptContext.type != scriptContext.UserEventType.CREATE && scriptContext.type != scriptContext.UserEventType.EDIT) {
                    log.debug(proceso, "no es evento create o edit, no hay que hacer nada= " + scriptContext.type);
                    return;
                }
                const objRecord = scriptContext.newRecord;
                if(objRecord.type == "creditmemo"){
                    log.debug(proceso, "no se puede ejecutar este codigo en NC, se rompe, dejar a cargo de afterSubmit");
                    return;
                }
                //borrarArticuloAjusteRedondeoYTaxDetail(objRecord);
                // si esta en true, entonces, hay lineas indeceadas por parte del usuario o script
                if (objRecord.getValue({ fieldId: "taxdetailsoverride" }) == true) {
                    // al ponerlo en falso, se borran todas las lineas de taxdetail y ademas hace que netsuite antes de empezar el afterSubmit calcule los impuestos.
                    log.debug(proceso, "se destilda taxdetailoverride");
                    // log.debug(proceso, "cantidad elementos lista taxdetailoverride antes desmarcar= "+objRecord.getLineCount("taxdetails"));
                    objRecord.setValue({ fieldId: "taxdetailsoverride", value: false });
                    // log.debug(proceso, "cantidad elementos lista taxdetailoverride despues desmarcar= "+objRecord.getLineCount("taxdetails"));
                } */


            } catch (error) {
                log.error(proceso + " catch general", error + JSON.stringify(error));
            }
        }

        function afterSubmit(scriptContext) {
            proceso = "afterSubmit";
            log.audit(proceso, "inicio");
            try {
                const recId = scriptContext.newRecord.id;
                const recType = scriptContext.newRecord.type;
                let objRecord = record.load({
                    type: recType,
                    id: recId
                });
                if (scriptContext.type != scriptContext.UserEventType.CREATE && scriptContext.type != scriptContext.UserEventType.EDIT) {
                    log.debug(proceso, "no es evento create o edit, no hay que hacer nada= " + scriptContext.type);
                    return;
                }

                log.debug({
                    title: 'values',
                    details: JSON.stringify({
                        total: objRecord.getValue({ fieldId: "total" }),
                        subtotal: objRecord.getValue({ fieldId: "subtotal" }),
                        taxtotal: objRecord.getValue({ fieldId: "taxtotal" }),
                        taxdetailsoverride: objRecord.getValue({ fieldId: "taxdetailsoverride" }),
                        type: objRecord.type,
                        id: objRecord.id
                    })
                })

                if (objRecord.type == "creditmemo") {
                    // credit memo al desAplicar y aplicar, no refresca subtotal y taxamount, por lo que hay que guardar el objeto y recargarlo...
                    desMarcarYMarcarApplyNC(objRecord);
                    objRecord.save();
                    objRecord = record.load({
                        type: recType,
                        id: recId
                    });
                }
                let tipoRegistro = objRecord.getValue({ fieldId: "custbody_l595_tipo_registro" })
                log.debug(proceso, "tipoRegistro =" + tipoRegistro);

                let tipoRegistroCode = search.lookupFields({
                    type: 'customrecord_l595_tipos_registros_cv',
                    id: tipoRegistro,
                    columns: ['custrecord_l595_tipo_registro_cv_codigo']
                }).custrecord_l595_tipo_registro_cv_codigo;
                log.debug(proceso, "tipoRegistroCode =" + JSON.stringify(tipoRegistroCode));
                const config = getConfiguracionAjustePorRedondeo(tipoRegistroCode);
                log.debug(proceso, "getConfiguracionAjustePorRedondeo=" + JSON.stringify(config));

                const diferencia = calcularDiferenciaImpuestos(objRecord, config.tasaImpuesto);
                log.debug(proceso, "diferencia =" + diferencia);

                if (diferencia == 0) {
                    log.audit(proceso, "la diferencia no es mayor a 0, no se creara ajuste por redondeo");
                    objRecord.save();
                    return;
                }
                objRecord.setValue({ fieldId: "taxdetailsoverride", value: true });

                let indexFila = objRecord.getLineCount("item");
                let indiceArticuloAjuste = -1;
                for (let i = 0; i < indexFila; i++) {
                    log.debug({
                        title: 'values',
                        details: "custcol_l595_es_ajuste_redondeo" +  objRecord.getSublistValue({ line: i, sublistId: "item", fieldId: "custcol_l595_es_ajuste_redondeo" })
                    })
                    if (objRecord.getSublistValue({ line: i, sublistId: "item", fieldId: "custcol_l595_es_ajuste_redondeo" }) == true) {
                        indiceArticuloAjuste = i;
                        log.debug(proceso, "indiceArticuloAjuste del articulo de redondeo agregado= " + indiceArticuloAjuste);
                    }
                }
                if (indiceArticuloAjuste == -1) {
                    let refLinea = agregarLineaArticuloRedondeo(objRecord, config.articulo, config.codigoImpuesto, config.tasaImpuesto);
                    log.debug(proceso, "taxDetailReference del articulo de redondeo agregado= " + refLinea);
                    agregarTaxDetailsLine(objRecord, refLinea, config.tipoImpuesto, config.codigoImpuesto, config.tasaImpuesto, diferencia);
                } else {
                    editarLineaArticuloRedondeo(objRecord, config.articulo, indiceArticuloAjuste);
                    let refLinea = objRecord.getSublistValue({ line: indiceArticuloAjuste, sublistId: "item", fieldId: "taxdetailsreference" });
                    log.debug(proceso, "taxDetailReference del articulo de redondeo editado= " + refLinea);
                    editarTaxDetailsLine(objRecord, refLinea, config.tipoImpuesto, config.codigoImpuesto, config.tasaImpuesto, diferencia);
                }


                objRecord.save();
                objRecord = record.load({
                    type: recType,
                    id: recId
                });
                desMarcarYMarcarApplyNC(objRecord);
                log.debug(proceso, "al final= total / subtotal / importe impuesto" + JSON.stringify([
                    objRecord.getValue({ fieldId: "total" }),
                    objRecord.getValue({ fieldId: "subtotal" }),
                    objRecord.getValue({ fieldId: "taxtotal" }),
                ]));
                objRecord.save();
            } catch (error) {
                log.error(proceso + " catch general", error + JSON.stringify(error));
            }
        }

        function agregarLineaArticuloRedondeo(objRecord, articuloId, codigoImpuesto, tasaImpuesto) {
            const FN = 'agregarLineaArticuloRedondeo';
            let sublistId = "item";
            const indexFila = objRecord.getLineCount("item");
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "item", value: articuloId });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "quantity", value: 1 });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "rate", value: 0 });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "amount", value: 0 });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "custcol_l595_codigo_impuesto", value: codigoImpuesto });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "custcol_l595_tasa_imp_art", value: tasaImpuesto });
            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "taxdetailsreference", value: "redondeo" + indexFila, ignoreFieldChange: false });

            objRecord.setSublistValue({ line: indexFila, sublistId: "item", fieldId: "custcol_l595_es_ajuste_redondeo", value: true });

            const taxDetailReference = objRecord.getSublistValue({
                sublistId: "item",
                fieldId: "taxdetailsreference",
                line: indexFila
            });
            if (utilidades.isEmpty(taxDetailReference)) {
                throw new Error("taxDetailReference esta vacio");
            }
            return taxDetailReference;
        }
        function editarLineaArticuloRedondeo(objRecord, articuloId, lineAjuste) {
            //const indexFila = objRecord.getLineCount("item");
            let sublistId = "item";
            objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "item", value: articuloId });
            objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "quantity", value: 1 });
            objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "rate", value: 0 });
            objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "amount", value: 0 });
            //objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "taxdetailsreference", value: "redondeo" + lineAjuste, ignoreFieldChange: false });

            objRecord.setSublistValue({ line: lineAjuste, sublistId: "item", fieldId: "custcol_l595_es_ajuste_redondeo", value: true });


            const taxDetailReference = objRecord.getSublistValue({
                sublistId: "item",
                fieldId: "taxdetailsreference",
                line: lineAjuste
            });
            if (utilidades.isEmpty(taxDetailReference)) {
                throw new Error("taxDetailReference esta vacio");
            }
            return taxDetailReference;
        }
        /**
         * 
         * @param {*} objRecord 
         * @param {*} ref Referencia de detalles de impuestos
         */
        function borrarTaxDetailByRef(objRecord, ref) {
            const indexFila = objRecord.getLineCount("taxdetails");
            for (let i = 0; i < indexFila; i++) {
                if (objRecord.getSublistValue({ line: i, sublistId: "taxdetails", fieldId: "taxdetailsreference" }) == ref) {
                    objRecord.removeLine({ sublistId: "taxdetails", line: i });
                    i--;
                }
            }
        }
        /**
         * 
         * @param {*} objRecord 
         * @param {*} ref Referencia de detalles de impuestos
         */
        function borrarArticuloByRef(objRecord, ref) {
            const indexFila = objRecord.getLineCount("item");
            for (let i = 0; i < indexFila; i++) {
                if (objRecord.getSublistValue({ line: i, sublistId: "item", fieldId: "taxdetailsreference" }) == ref) {
                    objRecord.removeLine({ sublistId: "item", line: i });
                    i--;
                }
            }
        }

        function desMarcarYMarcarApplyNC(objRecord) {
            const funcion = proceso + " desMarcarYMarcarApplyNC";
            if (objRecord.type != "creditmemo") {
                log.debug(funcion, "no es creditmemo no se puede desmarcar y marcar apply");
                return;
            }
            // Se desmarca el check de la factura aplicada si es el caso
            const idTransApply = [];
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
            log.debug(funcion, " idTransApply=" + JSON.stringify(idTransApply));
            if (!utilidades.isEmpty(idTransApply) && idTransApply.length > 0) {
                for (let j = 0; j < idTransApply.length; j++) {
                    objRecord.setSublistValue({ sublistId: "apply", fieldId: "apply", line: idTransApply[j].line, value: true });
                }
            }
        }

        function agregarTaxDetailsLine(objRecord, sublistFieldTaxDetail, tipoImpuesto, codigoImpuesto, tasaImpuesto, importeImpuesto) {

            const indexFila = objRecord.getLineCount("taxdetails");
            log.debug("agregarTaxDetailsLine", "dentro del for taxdetails numberOfItems= " + indexFila);

            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxdetailsreference", value: sublistFieldTaxDetail, ignoreFieldChange: false, forceSyncSourcing: true });


            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxtype", value: tipoImpuesto, ignoreFieldChange: false, forceSyncSourcing: true });


            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxcode", value: codigoImpuesto });
            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxbasis", value: 0 });
            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxrate", value: tasaImpuesto });
            objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxamount", value: importeImpuesto });

        }
        function editarTaxDetailsLine(objRecord, sublistFieldTaxDetail, tipoImpuesto, codigoImpuesto, tasaImpuesto, importeImpuesto) {

            let indexFila = -1;
            let countTaxDetails = objRecord.getLineCount("taxdetails");
            log.debug("countTaxDetails", "countTaxDetails= " + countTaxDetails);
            for (let i = 0; i < countTaxDetails; i++) {
                log.debug("taxdetailsreference", "taxdetailsreference= " + objRecord.getSublistValue({ line: i, sublistId: "taxdetails", fieldId: "taxdetailsreference" }));
                if (objRecord.getSublistValue({ line: i, sublistId: "taxdetails", fieldId: "taxdetailsreference" }) == sublistFieldTaxDetail) {
                    indexFila = i;
                    log.debug("indiceArticuloAjuste", "indiceArticuloAjuste del articulo de redondeo agregado= " + indexFila);
                }
            }

            log.debug("editarTaxDetailsLine", "dentro del for taxdetails numberOfItems= " + indexFila);

            if (indexFila != -1) {
                objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxbasis", value: 0 });
                objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxrate", value: tasaImpuesto });
                objRecord.setSublistValue({ line: indexFila, sublistId: "taxdetails", fieldId: "taxamount", value: importeImpuesto });
            } else {
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxdetailsreference", value: sublistFieldTaxDetail, ignoreFieldChange: false, forceSyncSourcing: true });
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxtype", value: tipoImpuesto, ignoreFieldChange: false, forceSyncSourcing: true });
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxcode", value: codigoImpuesto });
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxbasis", value: 0 });
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxrate", value: tasaImpuesto });
                objRecord.setSublistValue({ line: countTaxDetails, sublistId: "taxdetails", fieldId: "taxamount", value: importeImpuesto });
            }


        }

        function encontrarArticuloAjusteRedondeo(objRecord) {
            const referencias = [];
            const funcion = proceso + "-encontrarArticuloAjusteRedondeo";
            const cantidadArticulos = objRecord.getLineCount("item");
            for (let i = 0; i < cantidadArticulos; i++) {
                const esAjustePorRedondeo = objRecord.getSublistValue("item", "custcol_l595_es_ajuste_redondeo", i);
                if (esAjustePorRedondeo == true) {
                    referencias.push(objRecord.getSublistValue("item", "taxdetailsreference", i));
                }
            }
            log.debug(funcion, "articulos redondeo encontrados= " + JSON.stringify(referencias));
            return referencias;
        }

        function borrarArticuloAjusteRedondeoYTaxDetail(objRecord) {
            const funcion = proceso + " borrarArticuloAjusteRedondeoYTaxDetail";
            const articulosRedondeo = encontrarArticuloAjusteRedondeo(objRecord);
            log.debug(funcion, "cantidada items antes=" + objRecord.getLineCount("item"));
            log.debug(funcion, "cantidada taxdetails antes=" + objRecord.getLineCount("taxdetails"));
            articulosRedondeo.forEach(ref => {
                // tiene que ser estrictamente en este orden, sino la ref se pierde al borrar el articulo.
                borrarTaxDetailByRef(objRecord, ref);
                borrarArticuloByRef(objRecord, ref);
            });
            log.debug(funcion, "cantidada items despues=" + objRecord.getLineCount("item"));
            log.debug(funcion, "cantidada taxdetails despues=" + objRecord.getLineCount("taxdetails"));
        }

        /**
         * @deprecated lamentablemente, borrar un articulo, no hace que se borre su taxdetail, (no siempre..., aveces si funciona)
         * @param {*} objRecord 
         */
        function borrarArticuloAjusteRedondeo(objRecord) {
            const funcion = proceso + "-borrarArticuloAjusteRedondeo";
            const cantidadArticulos = objRecord.getLineCount("item");
            for (let i = 0; i < cantidadArticulos; i++) {
                const esAjustePorRedondeo = objRecord.getSublistValue("item", "custcol_l595_es_ajuste_redondeo", i);
                if (esAjustePorRedondeo == true) {
                    log.debug(funcion, "se encontro una linea de redondeo se elmina index=" + i);
                    objRecord.removeLine({ sublistId: "item", line: i });
                    i--;
                }
            }
        }

        function calcularDiferenciaImpuestos(objRecord) {
            const funcion = proceso + " calcularDiferenciaImpuestos";
            const totalImpuesto = objRecord.getValue({ fieldId: "taxtotal" });

            log.debug({
                title: 'values',
                details: JSON.stringify({
                    totalImpuesto: totalImpuesto
                })
            })

            if (totalImpuesto == 0) {
                return 0;
            }

            const itemsQuantity = objRecord.getLineCount({
                sublistId: 'taxdetails'
            });
            let amountTransaction = 0;
            log.debug(funcion, "amountTransaction = " + amountTransaction);
            let diferenciaTotal = 0;
            for (let i = 0; i < itemsQuantity; i++) {
                let rate = objRecord.getSublistValue('taxdetails', 'taxrate', i);
                // log.debug(funcion, 'rate linea : ' + rate);
                let taxamount = objRecord.getSublistValue('taxdetails', 'taxamount', i);
                // log.debug(funcion, 'taxamount linea : ' + taxamount);
                let amount = objRecord.getSublistValue('taxdetails', 'taxbasis', i);
                // log.debug(funcion, 'amount linea : ' + amount);

                log.debug({
                    title: 'itemsQuantity',
                    details: JSON.stringify({
                        i: i,
                        rate: rate,
                        taxamount: taxamount,
                        amount: amount,
                        taxbasis: objRecord.getSublistValue('taxdetails', 'taxbasis', i),
                    })
                })


                if (objRecord.getSublistValue('taxdetails', 'taxbasis', i) > 0 && objRecord.getSublistValue('taxdetails', 'taxamount', i) >= 0 && objRecord.getSublistValue('taxdetails', 'taxrate', i) > 0) {
                    amountTransaction = amountTransaction + objRecord.getSublistValue('taxdetails', 'taxbasis', i);

                    let diferenciaLinea = ((amount * rate) / 100) - taxamount;
                    log.debug({
                        title: 'diferenciaLinea',
                        details: `((${amount} * ${rate}) / 100) - ${taxamount}; diferencia= ${diferenciaLinea}`
                    })


                    log.debug(funcion, "diferenciaLinea " + diferenciaLinea);


                    diferenciaLinea = Math.round(diferenciaLinea);
                    log.debug(funcion, "diferenciaLinea round: " + diferenciaLinea);
                    diferenciaTotal = diferenciaTotal + diferenciaLinea;
                }
            }
            log.debug(funcion, "diferenciaTotal " + diferenciaTotal);
            return diferenciaTotal;
        }


        function getConfiguracionAjustePorRedondeo(tipoRegistroCode) {
            const funcion = proceso + "-getConfiguracionAjustePorRedondeo";
            const objRta = {
                articulo: "",
                codigoImpuesto: "",
                tipoImpuesto: "",
                tasaImpuesto: 0,
            };
            try {
                const objResultSet = utilidades.searchSavedPro("customsearch_l595_conf_ajuste_redondeo");
                if (objResultSet.error) {
                    log.error(funcion + " error searchSaved", JSON.stringify(objResultSet.descripcion));
                    throw new Error("error utilidades.searchSaved");
                }

                const resultSet = objResultSet.objRsponseFunction.result;
                const resultSearch = objResultSet.objRsponseFunction.search;

                if (!utilidades.isEmpty(resultSet) && resultSet.length > 0) {
                    const rta = resultSet[0];
                    objRta.articulo = tipoRegistroCode == "2" ? objRta.articuloCompra = rta.getValue({ name: resultSearch.columns[1] }) : rta.getValue({ name: resultSearch.columns[0] });
                    objRta.codigoImpuesto = rta.getValue({ name: resultSearch.columns[2] });
                    objRta.tasaImpuesto = rta.getValue({ name: resultSearch.columns[3] });
                    objRta.tipoImpuesto = rta.getValue({ name: resultSearch.columns[4] });
                    objRta.tasaImpuesto = parseFloat(objRta.tasaImpuesto.replace("%", ""), 10);
                } else {
                    throw new Error("no hay resultados configuracion ajuste por redondeo");
                }

            } catch (error) {
                log.error(funcion + " catch error", error + JSON.stringify(error));
                throw error;
            }

            return objRta;
        }



        return {
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit
        };
    }
);