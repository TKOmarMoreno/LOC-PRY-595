/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * @NAmdConfig /SuiteScripts/configuration_l595.json
 * Task          Date                Author                                         Remarks
 * DT-0000      27 Julio 2022       wilver Guzman <wilver.guzman@tekiio.com.ar>       
*/
define(['N/search', 'N/error', 'N/record', 'N/currentRecord', 'N/runtime', 'N/format', 'N/ui/dialog', 'L595/utilidades'],

    function (search, error, record, currentRecord, runtime, format, dialog, utilidades) {

        function isEmpty(value) {

            return value === '' || value === null || value === undefined || value === 'null' || value === 'undefined';
        }

        function beforeSubmit(context) {

            log.debug('BeforeSubmit', 'que tiene el context: ' + context.type)

            if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT || context.type == context.UserEventType.COPY) {

                const criterioEval = context.newRecord;
                const recId = criterioEval.id;

                const recType = criterioEval.type;

                if (recType != 'salesorder' && recType != 'customerpayment' && recType != 'vendorcredit') {

                    try {

                        let proceso = 'Validacion de campos';
                        log.debug(proceso, 'beforesubmit que tiene recID: ' + recId);


                        let i = 0;
                        let filters = new Array();

                        let sucNum = 'custrecord_l595_numerad_num_sucursal';
                        let ptoVNum = 'custrecord_l595_numerad_punto_venta';

                        let tipoTrans = recType;
                        let subsidry = criterioEval.getValue({ fieldId: 'subsidiary' });
                        let sucursal = criterioEval.getValue({ fieldId: 'custbody_l595_sucursal_venta' });
                        let ptoVenta = criterioEval.getValue({ fieldId: 'custbody_l595_punto_venta' });
                        let esTranTck = criterioEval.getValue({ fieldId: 'custbody_l595_trans_ticket' });
                        let esNotaDeb = criterioEval.getValue({ fieldId: 'custbody_l595_nd' });
                        let esTranExp = criterioEval.getValue({ fieldId: 'custbody_l595_trans_exportacion' });
                        let esNumMan = criterioEval.getValue({ fieldId: 'custbody_l595_numerador_manual' });
                        let boletaRes = criterioEval.getValue({ fieldId: 'custbody_l595_boleta_resimple' });
                        let pryNum = criterioEval.getValue({ fieldId: 'custbody_l595_numero' });
                        let pryNumL = criterioEval.getValue({ fieldId: 'custbody_l595_numero_localizado' });
                        let numRef = criterioEval.getValue({ fieldId: 'custbody_l56_ref_num' });
                        let tipoComprobante = criterioEval.getValue({ fieldId: 'custbody_l595_tipo_comprobante' });


                        let tipoComprobanteRec = search.lookupFields({
                            type: 'customrecord_l595_tipos_comprobantes',
                            id: tipoComprobante,
                            columns: ['custrecord_l595_tipos_comprobantes_fe']
                        });
                        if (tipoComprobanteRec.custrecord_l595_tipos_comprobantes_fe == false) return;



                        //Verifico si estan vacion los check Marks...
                        log.debug('esNotaDeb', esNotaDeb);
                        if (isEmpty(esNotaDeb)) {
                            esNotaDeb = 'F';
                        }

                        if (isEmpty(esTranExp)) {
                            esTranExp = 'F';
                        }

                        if (isEmpty(esTranTck)) {
                            esTranTck = 'F';
                        }
                        if (isEmpty(boletaRes)) {
                            boletaRes = 'F';
                        }

                        let timbrado = 'custrecord_l595_numerad_timbrado';
                        let subsid = 'custrecord_l595_numerad_subsdiaria';
                        let numElect = 'custrecord_l595_numerad_numera_electroni';
                        let numInicial = 'custrecord_l595_numerad_num_inicial'
                        let numActual = 'custrecord_l595_numerad_num_actual';
                        let longitudN = 'custrecord_l595_numerad_longitud';
                        let esTick = 'custrecord_l595_numerad_es_trans_ticket';
                        let tipoC = 'custrecord_l595_numerad_tipo_comprobante'



                        // se hace referenacia con B a los campos del body
                        let timbradoB = 'custbody_l595_timbrado';
                        let numElectB = 'custbody_l595_numerador_electronico';
                        let pryNumB = 'custbody_l595_numero';
                        let serie = 'custbody_l595_serie'
                        let tipoCB = 'custbody_l595_tipo_comprobante';
                        let pryNroLoc = 'custbody_l595_numero_localizado';
                        let refNB = 'custbody_l56_ref_num'


                        log.debug(proceso, 'tipo de transaccion: ' + tipoTrans)
                        //se busca el id acorde con el type 
                        let searchIdTT = search.create({
                            type: 'customlist_l595_tipos_transacciones',
                            columns: [{
                                name: 'internalId'
                            }],
                            filters: [{
                                name: 'name',
                                operator: 'is',
                                values: tipoTrans
                            }]
                        }).run().getRange({
                            start: 0,
                            end: 1000
                        });

                        let tipoTransF = searchIdTT[0].id

                        log.debug(proceso, 'tipoTransF: ' + tipoTransF);

                        /*   if (!isEmpty(recId))
                            filters[i++] = search.createFilter({
                                name: 'internalid',
                                operator: search.Operator.IS,
                                values: recId
                            }); */

                        filters[i++] = search.createFilter({
                            name: 'custrecord_l595_numerad_tipo_transaccion',
                            operator: search.Operator.IS,
                            values: tipoTransF
                        });

                        filters[i++] = search.createFilter({
                            name: 'isinactive',
                            operator: search.Operator.IS,
                            values: 'F'
                        });

                        if (!isEmpty(subsidry))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_subsdiaria',
                                operator: search.Operator.ANYOF,
                                values: subsidry
                            });

                        if (!isEmpty(serie))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_serie',
                                operator: search.Operator.ANYOF,
                                values: serie
                            });
                        if (!isEmpty(sucursal))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_num_sucursal',
                                operator: search.Operator.ANYOF,
                                values: sucursal
                            });
                        if (!isEmpty(ptoVenta))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_punto_venta',
                                operator: search.Operator.IS,
                                values: ptoVenta
                            });

                        if (!isEmpty(esNotaDeb))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_es_nota_debito',
                                operator: search.Operator.IS,
                                values: esNotaDeb
                            });
                        if (!isEmpty(esTranExp))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_es_trans_exporta',
                                operator: search.Operator.IS,
                                values: esTranExp
                            });

                        if (!isEmpty(boletaRes))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_es_bol_resimple',
                                operator: search.Operator.IS,
                                values: boletaRes
                            });
                        if (!isEmpty(esTranTck))
                            filters[i++] = search.createFilter({
                                name: 'custrecord_l595_numerad_es_trans_ticket',
                                operator: search.Operator.IS,
                                values: esTranTck
                            });

                        let results = search.create({
                            type: 'customrecord_l595_numeradores',
                            filters: filters,
                            columns: [`${timbrado}`, `${numElect}`, `${numInicial}`, `${numActual}`, `${tipoC}`, `${longitudN}`]
                        }).run().getRange({
                            start: 0,
                            end: 1000
                        });

                        log.debug(proceso, 'results: ', JSON.stringify(results));

                        if (results != null && results.length > 0) {
                            let idRes = results[0].id;
                            log.debug(proceso, 'PRY-Timbrado (Numeradores): ' + JSON.stringify(idRes));
                            criterioEval.setValue({ fieldId: timbradoB, value: results[0].getValue(timbrado) })
                            criterioEval.setValue({ fieldId: numElectB, value: results[0].getValue(numElect) })
                            criterioEval.setValue({ fieldId: tipoCB, value: results[0].getValue(tipoC) })
                            log.debug('tipoComprobante', results[0].getValue(tipoC));
                            let refNBD = criterioEval.getValue({ fieldId: 'custbody_l56_ref_num' });
                            criterioEval.setValue({ fieldId: refNB, value: results[0].id })
                            log.debug({
                                title: proceso,
                                details: ` el id del result es ${results[0].id}`
                            })
                            log.debug(proceso, 'Fin seteo campos');

                            let numEle = criterioEval.getValue({ fieldId: 'custbody_l595_numerador_electronico' });

                            if (numEle === 'F' || numEle === false || numEle === 'false') {

                                if (esNumMan === 'F' || esNumMan === false || esNumMan === 'false') {
                                    log.debug(proceso, 'no es Numerador Electronico y existen coincidencias')
                                    //let recId = results[0].id

                                    //seteo de valores en el body
                                    let numActVerf = results[0].getValue(numActual);
                                    log.debug(proceso, 'numActual es: ' + numActual);
                                    let prySetNumB = "";
                                    let cantidadCeros = "";
                                    let num = '0';

                                    //longitud para restar

                                    let longParRest = results[0].getValue(longitudN)
                                    if (isEmpty(numActVerf)) {

                                        prySetNumB = (results[0].getValue(numInicial)) * 1 + 1;

                                    } else {

                                        prySetNumB = (results[0].getValue(numActual)) * 1 + 1;

                                    }
                                    log.debug(proceso, 'Que tiene prySetNumB :' + prySetNumB);
                                    log.debug(proceso, 'Que tiene longParRest :' + longParRest);

                                    //cantodad de ceros para rellenar la longitud
                                    cantidadCeros = longParRest - prySetNumB.toString().length;
                                    for (let i = 1; i < cantidadCeros; i++) { num += 0 }
                                    pryNumFinal = num + prySetNumB

                                    let soId = idRes;
                                    let recSO = search.lookupFields({
                                        type: "customrecord_l595_numeradores",
                                        id: soId,
                                        columns: [sucNum, ptoVNum]
                                    });
                                    let sucText = recSO.custrecord_l595_numerad_num_sucursal[0].text;
                                    let ptovText = recSO.custrecord_l595_numerad_punto_venta[0].text;
                                    let recIdN = results[0].id
                                    function putNumber() {
                                        criterioEval.setValue({ fieldId: pryNumB, value: pryNumFinal });
                                        //Numero localizado
                                        let pryNLVal = `${sucText}-${ptovText}-${pryNumFinal}`;
                                        criterioEval.setValue({ fieldId: pryNroLoc, value: pryNLVal });
                                    }
                                    if (isEmpty(recId)) {
                                        putNumber();
                                        updateNum();
                                    } else {
                                        if (refNBD == results[0].id) {
                                            log.debug(proceso, 'No Se actualizaron los datos Numeracion' + 'nr: ' + numRef + 'id: ' + results[0].id);
                                        } else {
                                            log.debug(proceso, 'Se actualizaron los datos de Numeracion' + 'nr: ' + numRef + 'id: ' + results[0].id);
                                            putNumber();
                                            updateNum();

                                        }
                                        if (pryNum === '' || pryNumL === '') {

                                            putNumber();
                                            updateNum();
                                        }

                                    }

                                    //texto de sucursal y pto de venta

                                    log.debug(proceso, 'Proceso culminado, actualizados los registros');
                                    log.debug(proceso, 'no es Numerador Electronico y existen coincidencias')


                                    //seteo de valores en el body




                                    function updateNum() {
                                        record.submitFields({
                                            type: 'customrecord_l595_numeradores',
                                            id: recIdN,
                                            values: {
                                                custrecord_l595_numerad_num_actual: prySetNumB
                                            },
                                            options: {
                                                ignoreMandatoryFields: true
                                            }
                                        })
                                    }

                                    log.debug(proceso, 'Proceso culminado, actualizados los registros');

                                } else {
                                    log.debug(proceso, 'numerador manual sin datos incluidos');


                                }


                            } log.debug(proceso, 'Fin prooceso con Exito');

                        }


                        //log.debug(proceso, 'que tiene Sucursal:' + recSO.custrecord_l595_numerad_num_sucursal[0].text);

                        //criterioEval.setValue({ fieldId: pryNroLoc, value: sunNumB })

                    } catch (error) {

                        log.error(error, 'Erro ao criterio de proceso' + error.message);
                    }

                }

            }
        }

        function afterSubmit(context) {
            log.debug('afterSubmit', 'que tiene el context: ' + context.type)
            if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT || context.type == context.UserEventType.COPY) {
                let criterioEval = context.newRecord;
                let recType = criterioEval.type;
                let recId = criterioEval.id;

                if (recType != 'itemfulfillment') {

                    //let montoNum = criterioEval.getText('total').toString();
                    let totalValue = criterioEval.getValue('total')
                    log.debug('AfterSubmit: ', 'totalValue: ' + totalValue);
                    if (isEmpty(totalValue)) return;
                    let montoNum = totalValue.toFixed(2)
                    log.debug('AfterSubmit: ', 'que tiene montoNum: ' + montoNum);
                    const numeroEnLetras = utilidades.convertiraLetras(totalValue, 'ES')

                    record.submitFields({
                        type: recType,
                        id: recId,
                        values: {
                            custbody_l595_monto_escrito: numeroEnLetras
                        },
                        options: {
                            ignoreMandatoryFields: true
                        }
                    })
                }

            }








            return;
        }



        return {
            beforeSubmit: beforeSubmit,
            afterSubmit: afterSubmit

        }
    }
)