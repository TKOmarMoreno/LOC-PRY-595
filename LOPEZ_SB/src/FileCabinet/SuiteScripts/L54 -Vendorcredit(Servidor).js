/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
 define(["N/search"],

    function (search) {
      /*global define log */
  
      function isEmpty(value) {
  
        return value === "" || value === null || value === undefined || value === "null" || value === "undefined";
      }
  
  
      Number.prototype.toFixedOK = function (decimals) {
        const sign = this >= 0 ? 1 : -1;
        return (Math.round((this * Math.pow(10, decimals)) + (sign * 0.001)) / Math.pow(10, decimals)).toFixed(decimals);
      };
  
      function esOneworld() {
        const filters = [search.createFilter({
          name: "isinactive",
          operator: search.Operator.IS,
          values: false
        }),
        search.createFilter({
          name: "custrecord_l54_es_oneworld",
          operator: search.Operator.IS,
          values: true
        })];
  
        const searchresults = search.create({
          type: "customrecord_l54_datos_impositivos_emp",
          filters: filters,
        }).run().getRange({
          start: 0,
          end: 1000
        });
  
        if (searchresults != null && searchresults.length > 0) {
  
          return true;
        } else {
  
          return false;
        }
      }
  
      function obtenerArreglo_impuesto(subsidiaria) {
  
        try {
          log.debug("obtenerArreglo_impuesto", "INICIO - obtenerArreglo_impuesto");
  
          var informacionArregloImpuesto = new Array();
  
          const filtroImpuesto = new Array();
  
          filtroImpuesto[0] = search.createFilter({
            name: "isinactive",
            operator: search.Operator.IS,
            values: false
          });
  
          const formula_id = "{internalid}";
  
          filtroImpuesto[1] = search.createFilter({
            name: "formulanumeric",
            formula: "{internalid}",
            operator: search.Operator.GREATERTHAN,
            values: 0 //change
          });
  
  
          const columnaImpuesto = [search.createColumn({
            name: "custrecord_l54_excluir_proc_txt_cv"
          }),
          search.createColumn({
            name: "custrecord_3k_id_impuesto_afip"
          }),
          search.createColumn({
            name: "custrecord_l54_columna_acumulacion"
          }),
          search.createColumn({
            name: "custrecord_l54_tipo_percepcion"
          }),
          search.createColumn({
            name: "custrecord_l54_iva_exento"
          }),
          search.createColumn({
            name: "custrecord_l54_es_percepcion"
          }),
          search.createColumn({
            name: "internalid"
          })];
  
          const resultadoImpuesto = search.create({
            type: "salestaxitem",
            filters: filtroImpuesto,
            columns: columnaImpuesto
          }).run().getRange({
            start: 0,
            end: 1000
          });
  
          log.debug("obtenerArreglo_impuesto", "resultadoImpuesto - length" + resultadoImpuesto.length);
  
          if (resultadoImpuesto != null && resultadoImpuesto.length > 0) {
            for (let i = 0; i < resultadoImpuesto.length; i++) {
              informacionArregloImpuesto[i] = new Object();
              informacionArregloImpuesto[i].impuesto = resultadoImpuesto[i].getValue("internalid");
              informacionArregloImpuesto[i].excluirProcTXT = resultadoImpuesto[i].getValue("custrecord_l54_excluir_proc_txt_cv");
              informacionArregloImpuesto[i].idAFIP = resultadoImpuesto[i].getValue("custrecord_3k_id_impuesto_afip");
              informacionArregloImpuesto[i].colAcumulacion = resultadoImpuesto[i].getValue("custrecord_l54_columna_acumulacion");
              informacionArregloImpuesto[i].tipoPercepcion = resultadoImpuesto[i].getValue("custrecord_l54_tipo_percepcion");
              informacionArregloImpuesto[i].IVAExento = resultadoImpuesto[i].getValue("custrecord_l54_iva_exento");
              informacionArregloImpuesto[i].esPercepcion = resultadoImpuesto[i].getValue("custrecord_l54_es_percepcion");
            }
          }
        } catch (e) {
          log.error("obtenerArreglo_impuesto", "Error Netsuite - obtenerArreglo_impuesto - Motivo: " + e.message);
        }
  
        //log.debug('obtenerArreglo_impuesto', 'informacionArregloImpuesto: ' + JSON.stringify(informacionArregloImpuesto));
        log.debug("obtenerArreglo_impuesto", "FIN - obtenerArreglo_impuesto");
        return informacionArregloImpuesto;
      }
  
  
      function obtener_impuesto(arregloImpuestos, impuesto) {
  
        try {
          log.debug("obtener_impuesto", "INICIO - obtener_impuesto");
          var informacionImpuesto = new Object();
          informacionImpuesto.encontrado = false;
          informacionImpuesto.custrecord_l54_excluir_proc_txt_cv = "F";
          informacionImpuesto.custrecord_3k_id_impuesto_afip = "";
          informacionImpuesto.custrecord_l54_columna_acumulacion = "";
          informacionImpuesto.custrecord_l54_tipo_percepcion = "";
          informacionImpuesto.custrecord_l54_iva_exento = "F";
          informacionImpuesto.custrecord_l54_es_percepcion = "F";
  
          if (arregloImpuestos != null && arregloImpuestos.length > 0 && !isEmpty(impuesto)) {
            const resultadoImpuestos = arregloImpuestos.filter(function (obj) {
              return (obj.impuesto === impuesto);
            });
  
            if (!isEmpty(resultadoImpuestos) && resultadoImpuestos.length > 0) {
              informacionImpuesto.encontrado = true;
  
              informacionImpuesto.custrecord_l54_excluir_proc_txt_cv = resultadoImpuestos[0].excluirProcTXT;
              informacionImpuesto.custrecord_3k_id_impuesto_afip = resultadoImpuestos[0].idAFIP;
              informacionImpuesto.custrecord_l54_columna_acumulacion = resultadoImpuestos[0].colAcumulacion;
              informacionImpuesto.custrecord_l54_tipo_percepcion = resultadoImpuestos[0].tipoPercepcion;
              informacionImpuesto.custrecord_l54_iva_exento = resultadoImpuestos[0].IVAExento;
              informacionImpuesto.custrecord_l54_es_percepcion = resultadoImpuestos[0].esPercepcion;
              informacionImpuesto.custrecord_l54_otro_tributo = resultadoImpuestos[0].esOtroTributo;
              return informacionImpuesto;
            }
          }
        } catch (e) {
          log.error("obtener_impuesto", "Error Netsuite - obtener_impuesto - Motivo: " + e.message);
        }
  
        log.debug("obtener_impuesto", "informacionImpuesto: " + JSON.stringify(informacionImpuesto));
        log.debug("obtener_impuesto", "FIN - obtener_impuesto");
        return null;
      }
  
  
      function actualizarLineasPorIva(context) {
  
        const objRecord = context.newRecord;
  
        // actualizar lineas, tanto items como expenses
        // si la linea de la transacciÃ³n tiene IVA, hay que copiar el campo IMPORTE NETO a NETO GRAVADO
        // si la linea no tiene IVA, hay que copiar IMPORTE NETO a NETO NO GRAVADO
  
        log.debug("actualizarLineasPorIva", "INICIO - actualizarLineasPorIva");
        try {
          const countItems = objRecord.getLineCount({ sublistId: "item" });
          const countExpenses = objRecord.getLineCount({ sublistId: "expense" });
          const tc = objRecord.getValue({ fieldId: "exchangerate" });
  
          let subsidiaria = null;
          const esOneWorld = esOneworld();
          if (esOneWorld) {
            subsidiaria = objRecord.getValue({ fieldId: "subsidiary" });
          }
  
          const arrayAlicuotas = new Array();
  
          const camposImpuestos = ["custrecord_l54_excluir_proc_txt_cv", "custrecord_3k_id_impuesto_afip", "custrecord_l54_columna_acumulacion", "custrecord_l54_tipo_percepcion", "custrecord_l54_iva_exento", "custrecord_l54_es_percepcion"];
          const arregloCodigosImpuestos = obtenerArreglo_impuesto(subsidiaria);
  
          let resultadosImpuestos = null;
  
          log.debug("actualizarLineasPorIva", "countItems:" + countItems);
  
          for (let repItem = 0; repItem < countItems; repItem++) {
  
            resultadosImpuestos = null;
  
            var importe_neto = objRecord.getSublistValue({
              sublistId: "item",
              fieldId: "amount",
              line: repItem
            });
  
            var importe_iva = objRecord.getSublistValue({
              sublistId: "item",
              fieldId: "taxamount",
              line: repItem
            });
  
            var transCodImpuesto = objRecord.getSublistValue({
              sublistId: "item",
              fieldId: "taxcode",
              line: repItem
            });
  
            const tipoItem = objRecord.getSublistValue({
              sublistId: "item",
              fieldId: "itemtype",
              line: repItem
            });
  
            var impuestoInterno = objRecord.getSublistValue({
              sublistId: "item",
              fieldId: "custcol_l54_impuesto_interno",
              line: repItem
            });
  
            if (tipoItem != "Subtotal" && tipoItem != "Description") {
  
              // Blanquear Columnas de Percepcion e IVA Extento
              objRecord.setSublistValue({
                sublistId: "item",
                fieldId: "custcol_l54_es_percepcion",
                line: repItem,
                value: false // 'F' - migrado 2.X
              });
  
              objRecord.setSublistValue({
                sublistId: "item",
                fieldId: "custcol_l54_iva_exento",
                line: repItem,
                value: false // 'F' - migrado 2.X
              });
  
              objRecord.setSublistValue({
                sublistId: "item",
                fieldId: "custcol_l54_id_tipo_impuesto",
                line: repItem,
                value: ""
              });
  
              //var esPercepcion = nlapiGetLineItemValue('item', 'custcol_l54_pv_creada', repItem);
  
              var porcentajeImpuestoParcial = objRecord.getSublistValue({
                sublistId: "item",
                fieldId: "custcol_l54_tasa_impuesto",
                line: repItem
              });
  
              log.debug("porcentajeImpuestoParcial", "valor1 - porcentajeImpuestoParcial: " + porcentajeImpuestoParcial);
  
  
              var porcentajeImpuesto = porcentajeImpuestoParcial;
  
              if (porcentajeImpuestoParcial.toString().search("%") != -1)
                porcentajeImpuesto = porcentajeImpuestoParcial.substring(0, porcentajeImpuestoParcial.length - 1);
              porcentajeImpuesto = parseFloat(porcentajeImpuesto, 10) / 100;
  
              var codigoImpuestoAFIP = "";
              var excluirImpuestoAFIP = false; // MIGRADO
              var esPercepcion = false; // MIGRADO
              if (!isEmpty(transCodImpuesto)) {
                //resultadosImpuestos = nlapiLookupField('salestaxitem', transCodImpuesto, camposImpuestos);
                resultadosImpuestos = obtener_impuesto(arregloCodigosImpuestos, transCodImpuesto);
                log.debug("actualizarLineasPorIva", "ITEMS - resultadosImpuestos: " + JSON.stringify(resultadosImpuestos));
                if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true) {
                  excluirImpuestoAFIP = resultadosImpuestos.custrecord_l54_excluir_proc_txt_cv;
                  esPercepcion = resultadosImpuestos.custrecord_l54_es_percepcion;
                  if (isEmpty(excluirImpuestoAFIP))
                    excluirImpuestoAFIP = false; // MIGRADO
                  if (excluirImpuestoAFIP != true) // MIGRADO
                    codigoImpuestoAFIP = resultadosImpuestos.custrecord_3k_id_impuesto_afip;
                }
                else {
                  log.error("Error guardando la transacciÃ³n y actualizando las lineas.", "Error Obteniendo Informacion del Impuesto con ID Interno : " + transCodImpuesto);
                }
              }
  
              const isEmptyPercepcion = objRecord.getSublistValue({ sublistId: "item", fieldId: "custcol_l54_percepciones", line: repItem });
  
              if (!isEmpty(isEmptyPercepcion)) {
                esPercepcion = true;// MIGRADO
              }
              if (!isEmpty(codigoImpuestoAFIP) && (importe_iva != 0 && importe_iva != 0.00)) {
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_id_tipo_impuesto",
                  line: repItem,
                  value: codigoImpuestoAFIP
                });
  
                if (arrayAlicuotas.length > 0) {
                  if (arrayAlicuotas.indexOf(codigoImpuestoAFIP) == -1) {
                    arrayAlicuotas.push(codigoImpuestoAFIP);
                  }
                } else {
                  arrayAlicuotas.push(codigoImpuestoAFIP);
                }
              }
  
              if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true) {
                var columnaAcumulacion = resultadosImpuestos.custrecord_l54_columna_acumulacion;
                if (!isEmpty(columnaAcumulacion)) {
                  objRecord.setSublistValue({
                    sublistId: "item",
                    fieldId: "custcol_l54_col_acumulacion_iva_cpras",
                    line: repItem,
                    value: columnaAcumulacion
                  });
                }
                var tipoPercepcion = resultadosImpuestos.custrecord_l54_tipo_percepcion;
                if (!isEmpty(tipoPercepcion)) {
                  objRecord.setSublistValue({
                    sublistId: "item",
                    fieldId: "custcol_l54_col_acumulacion_iva_cpras",
                    line: repItem,
                    value: tipoPercepcion
                  });
                }
              }
  
              var importeNetoNoGravado = 0.00;
              var importeNetoGravado = 0.00;
              var importeExento = 0.00;
  
              log.debug("importe_iva", "importe_iva:" + JSON.stringify(importe_iva));
  
              if (importe_iva != 0 && importe_iva != 0.00 && importe_iva != null && importe_iva != "" && esPercepcion == false) { // MIGRADO
  
                importeNetoGravado = parseFloat((parseFloat(importeNetoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
  
                log.debug("importeNetoGravado", "importeNetoGravado - valor:" + JSON.stringify(importeNetoGravado));
  
                log.debug("importeNetoNoGravado", "importeNetoNoGravado - valor:" + JSON.stringify(importeNetoNoGravado));
  
                log.debug("importeExento", "importeExento - valor:" + JSON.stringify(importeExento));
  
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_neto_no_gravado",
                  line: repItem,
                  value: importeNetoNoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_neto_gravado",
                  line: repItem,
                  value: importeNetoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_exento",
                  line: repItem,
                  value: importeExento
                });
  
              } else {
  
                if (esPercepcion == true) { // MIGRADO
                  /*if (isEmpty(resultadosImpuestos.custrecord_l54_iva_exento) || resultadosImpuestos.custrecord_l54_iva_exento == 'F') {
                  // Es una Percepcion
                  importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
                  var importeImpuestoPercepcion = 0.00;
                  if (importe_neto != 0.00 && importe_neto != 0 && importe_neto != "")
                    importeImpuestoPercepcion = parseFloat((parseFloat((importe_neto * tc), 10) * porcentajeImpuesto), 10);
                  else
                    importeImpuestoPercepcion = parseFloat(parseFloat((importe_iva * tc), 10), 10);
      
                  importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat(importeImpuestoPercepcion, 10)), 10);
                    
                }*/
                  /*else{
                // Es Importe EXENTO
                importeExento=parseFloat((parseFloat(importeExento, 10) + parseFloat((importe_neto * tc), 10)), 10);
                nlapiSetLineItemValue('item', 'custcol_l54_iva_exento', repItem, 'T');
                }*/
                  importeNetoNoGravado = parseFloat(0.00, 10);
                } else {
                  if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true && resultadosImpuestos.custrecord_l54_iva_exento != true && impuestoInterno != true) { // MIGRADO
                    importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
                  } else {
                    if (impuestoInterno != true) { // MIGRADO
                      importeExento = parseFloat((parseFloat(importeExento, 10) + parseFloat((importe_neto * tc), 10)), 10);
  
                      objRecord.setSublistValue({
                        sublistId: "item",
                        fieldId: "custcol_l54_iva_exento",
                        line: repItem,
                        value: true // 'T' - Migrado 2.X
                      });
                    }
                  }
                }
  
                log.debug("importeNetoGravado", "importeNetoGravado - valor2:" + JSON.stringify(importeNetoGravado));
  
                log.debug("importeNetoNoGravado", "importeNetoNoGravado - valor2:" + JSON.stringify(importeNetoNoGravado));
  
                log.debug("importeExento", "importeExento - valor2:" + JSON.stringify(importeExento));
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_neto_gravado",
                  line: repItem,
                  value: importeNetoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_neto_no_gravado",
                  line: repItem,
                  value: importeNetoNoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_importe_exento",
                  line: repItem,
                  value: importeExento
                });
  
              }
  
              var notEmptyPercepcion = objRecord.getSublistValue({ sublistId: "item", fieldId: "custcol_l54_percepciones", line: repItem });
  
              if (esPercepcion == true || !isEmpty(notEmptyPercepcion)) { // MIGRADO
  
                objRecord.setSublistValue({
                  sublistId: "item",
                  fieldId: "custcol_l54_es_percepcion",
                  line: repItem,
                  value: true // 'T' - Migrado 2.X
                });
              }
  
              log.debug("actualizarLineasPorIva", "Se actualizo la li­nea de articulos en la Transaccion exitosamente.");
            }
          }
  
          try {
            for (let repExpense = 0; repExpense < countExpenses; repExpense++) {
  
              // Blanquear Columnas de Percepcion e IVA Extento
              objRecord.setSublistValue({
                sublistId: "expense",
                fieldId: "custcol_l54_es_percepcion",
                line: repExpense,
                value: false // 'F' - Migrado 2.X
              });
  
              objRecord.setSublistValue({
                sublistId: "expense",
                fieldId: "custcol_l54_iva_exento",
                line: repExpense,
                value: false // 'F' - Migrado 2.X
              });
  
  
              objRecord.setSublistValue({
                sublistId: "expense",
                fieldId: "custcol_l54_id_tipo_impuesto",
                line: repExpense,
                value: ""
              });
  
              resultadosImpuestos = null;
  
              importe_neto = objRecord.getSublistValue({
                sublistId: "expense",
                fieldId: "amount",
                line: repExpense
              });
  
              importe_iva = objRecord.getSublistValue({
                sublistId: "expense",
                fieldId: "taxamount",
                line: repExpense
              });
  
              transCodImpuesto = objRecord.getSublistValue({
                sublistId: "expense",
                fieldId: "taxcode",
                line: repExpense
              });
  
              impuestoInterno = objRecord.getSublistValue({
                sublistId: "expense",
                fieldId: "custcol_l54_impuesto_interno",
                line: repExpense
              });
  
              //esPercepcion = nlapiGetLineItemValue('expense', 'custcol_l54_pv_creada', repExpense);
              esPercepcion = false; // MIGRADO
  
              porcentajeImpuestoParcial = objRecord.getSublistValue({
                sublistId: "expense",
                fieldId: "custcol_l54_tasa_impuesto",
                line: repExpense
              });
  
              log.debug("porcentajeImpuestoParcial", "porcentajeImpuestoParcial:" + porcentajeImpuestoParcial);
  
              log.debug("porcentajeImpuestoParcial", "porcentajeImpuestoParcial - JSON:" + JSON.stringify(porcentajeImpuestoParcial));
  
              porcentajeImpuesto = porcentajeImpuestoParcial;
  
              log.debug("porcentajeImpuesto", "porcentajeImpuesto:" + porcentajeImpuesto);
  
              log.debug("porcentajeImpuesto", "porcentajeImpuesto - JSON:" + JSON.stringify(porcentajeImpuesto));
  
              if (porcentajeImpuestoParcial.toString().search("%") != -1)
                porcentajeImpuesto = porcentajeImpuestoParcial.substring(0, porcentajeImpuestoParcial.length - 1);
              porcentajeImpuesto = parseFloat(porcentajeImpuesto, 10) / 100;
  
              codigoImpuestoAFIP = "";
              excluirImpuestoAFIP = false; //MIGRADO
              if (!isEmpty(transCodImpuesto)) {
                //resultadosImpuestos = nlapiLookupField('salestaxitem', transCodImpuesto, camposImpuestos);
                resultadosImpuestos = obtener_impuesto(arregloCodigosImpuestos, transCodImpuesto);
                log.debug("actualizarLineasPorIva", "EXPENSAS - resultadosImpuestos: " + JSON.stringify(resultadosImpuestos));
                if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true) {
                  excluirImpuestoAFIP = resultadosImpuestos.custrecord_l54_excluir_proc_txt_cv;
                  esPercepcion = resultadosImpuestos.custrecord_l54_es_percepcion;
                  if (isEmpty(excluirImpuestoAFIP))
                    excluirImpuestoAFIP = false; // MIGRADO
                  if (excluirImpuestoAFIP != true) // MIGRADO
                    codigoImpuestoAFIP = resultadosImpuestos.custrecord_3k_id_impuesto_afip;
                }
                else {
                  log.error("Error guardando la transacciÃ³n y actualizando las lineas.", "Error Obteniendo Informacion del Impuesto con ID Interno : " + transCodImpuesto);
                }
              }
              if (!isEmpty(objRecord.getSublistValue({ sublistId: "expense", fieldId: "custcol_l54_percepciones", line: repExpense }))) {
                esPercepcion = true; //MIGRADO
              }
              if (!isEmpty(codigoImpuestoAFIP) && (importe_iva != 0 && importe_iva != 0.00)) {
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_id_tipo_impuesto",
                  line: repExpense,
                  value: codigoImpuestoAFIP
                });
  
                if (arrayAlicuotas.length > 0) {
                  if (arrayAlicuotas.indexOf(codigoImpuestoAFIP) == -1) {
                    arrayAlicuotas.push(codigoImpuestoAFIP);
                  }
                } else {
                  arrayAlicuotas.push(codigoImpuestoAFIP);
                }
              }
  
              if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true) {
                columnaAcumulacion = resultadosImpuestos.custrecord_l54_columna_acumulacion;
                if (!isEmpty(columnaAcumulacion)) {
  
                  objRecord.setSublistValue({
                    sublistId: "expense",
                    fieldId: "custcol_l54_col_acumulacion_iva_cpras",
                    line: repExpense,
                    value: columnaAcumulacion
                  });
                }
  
                tipoPercepcion = resultadosImpuestos.custrecord_l54_tipo_percepcion;
  
                if (!isEmpty(tipoPercepcion)) {
  
                  objRecord.setSublistValue({
                    sublistId: "expense",
                    fieldId: "custcol_l54_col_acumulacion_iva_cpras",
                    line: repExpense,
                    value: tipoPercepcion
                  });
                }
              }
  
              importeNetoNoGravado = 0.00;
              importeNetoGravado = 0.00;
              importeExento = 0.00;
  
              //if (importe_iva != 0 && importe_iva != 0.00 && importe_iva != null && importe_iva != '' && esPercepcion == 'F') { //MIGRADO
              if (importe_iva != 0 && importe_iva != 0.00 && importe_iva != null && importe_iva != "" && esPercepcion == false) {
                importeNetoGravado = parseFloat((parseFloat(importeNetoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
  
                log.debug("importeNetoGravado", "importeNetoGravado - valor3:" + JSON.stringify(importeNetoGravado));
  
                log.debug("importeNetoNoGravado", "importeNetoNoGravado - valor3:" + JSON.stringify(importeNetoNoGravado));
  
                log.debug("importeExento", "importeExento - valor3:" + JSON.stringify(importeExento));
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_neto_no_gravado",
                  line: repExpense,
                  value: importeNetoNoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_neto_gravado",
                  line: repExpense,
                  value: importeNetoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_exento",
                  line: repExpense,
                  value: importeExento
                });
  
              } else {
                if (esPercepcion == true) { // MIGRADO - esPercepcion == 'T' 
                  /*if (isEmpty(resultadosImpuestos.custrecord_l54_iva_exento) || resultadosImpuestos.custrecord_l54_iva_exento == 'F') {
                // Es una Percepcion o IVA 0%
                importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
                var importeImpuestoPercepcion = 0.00;
                if (importe_neto != 0.00 && importe_neto != 0 && importe_neto != "")
                  importeImpuestoPercepcion = parseFloat((parseFloat((importe_neto * tc), 10) * porcentajeImpuesto), 10);
                else
                  importeImpuestoPercepcion = parseFloat(parseFloat((importe_iva * tc), 10), 10);
      
                importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat(importeImpuestoPercepcion, 10)), 10);
                  
              }*/
                  /*else{
              // Es Importe EXENTO
              importeExento=parseFloat((parseFloat(importeExento, 10) + parseFloat((importe_neto * tc), 10)), 10);
              nlapiSetLineItemValue('expense', 'custcol_l54_iva_exento', repExpense, 'T');
              }*/
                  importeNetoNoGravado = parseFloat(0.00, 10);
                } else {
                  //if (resultadosImpuestos!=null && resultadosImpuestos.encontrado==true && resultadosImpuestos.custrecord_l54_iva_exento != 'T' && impuestoInterno!='T' || MIGRADO
                  if (resultadosImpuestos != null && resultadosImpuestos.encontrado == true && resultadosImpuestos.custrecord_l54_iva_exento != true && impuestoInterno != true) {
                    importeNetoNoGravado = parseFloat((parseFloat(importeNetoNoGravado, 10) + parseFloat((importe_neto * tc), 10)), 10);
                  } else {
                    if (impuestoInterno != true) { // MIGRADO
  
                      importeExento = parseFloat((parseFloat(importeExento, 10) + parseFloat((importe_neto * tc), 10)), 10);
  
                      objRecord.setSublistValue({
                        sublistId: "expense",
                        fieldId: "custcol_l54_iva_exento",
                        line: repExpense,
                        value: true // 'T' - migrado 2.X
                      });
  
                    }
                  }
                }
  
                log.debug("importeNetoGravado", "importeNetoGravado - valor4:" + JSON.stringify(importeNetoGravado));
  
                log.debug("importeNetoNoGravado", "importeNetoNoGravado - valor4:" + JSON.stringify(importeNetoNoGravado));
  
                log.debug("importeExento", "importeExento - valor4:" + JSON.stringify(importeExento));
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_neto_gravado",
                  line: repExpense,
                  value: importeNetoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_neto_no_gravado",
                  line: repExpense,
                  value: importeNetoNoGravado
                });
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_importe_exento",
                  line: repExpense,
                  value: importeExento
                });
              }
  
              notEmptyPercepcion = objRecord.getSublistValue({ sublistId: "expense", fieldId: "custcol_l54_percepciones", line: repExpense });
  
              if (esPercepcion == true || !isEmpty(notEmptyPercepcion)) { // MIGRADO
  
                objRecord.setSublistValue({
                  sublistId: "expense",
                  fieldId: "custcol_l54_es_percepcion",
                  line: repExpense,
                  value: true // 'T' - Migrado 2.X
                });
  
              }
  
              log.debug("actualizarLineasPorIva", "Se actualizo la linea de Gastos en la Transaccion exitosamente.");
  
            }
  
          } catch (e) {
            log.debug("actualizarLineasPorIva - ERROR", "ERROR:" + e.message);
          }
  
  
          if (arrayAlicuotas.length > 0) {
            objRecord.setValue({
              fieldId: "custbody_l54_cant_alicuotas",
              value: arrayAlicuotas.length,
              ignoreFieldChange: true
            });
          } else {
            objRecord.setValue({
              fieldId: "custbody_l54_cant_alicuotas",
              value: 0,
              ignoreFieldChange: true
            });
          }
        } catch (e) {
          log.error("Error guardando la transacciÃ³n y actualizando las lineas.", "NetSuite error: " + e.message);
          log.error("Error guardando la transacciÃ³n y actualizando las lineas.", "NetSuite error: " + e);
        }
  
        log.debug("actualizarLineasPorIva", "FIN - actualizarLineasPorIva");
        // --- fin de actualizaciÃ³n de lineas
      }
  
      function beforeSubmit(context) { //l54beforeSubmitVendorcredit
  
        if (context.type == context.UserEventType.CREATE || context.type == context.UserEventType.EDIT) {
  
          // actualizaciÃ³n de lineas por IVA
          actualizarLineasPorIva(context);
        }
      }
  
  
      return {
        beforeSubmit: beforeSubmit
      };
  
    });