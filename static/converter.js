function convertFlowchartSvgToMermaidText(svgElement) {
  if (!svgElement) return null;

    console.log("Starting flowchart conversion with hierarchical logic...");
  let mermaidCode = "flowchart TD\n\n";
  const nodes = {}; 
  const clusters = {}; 
    const parentMap = {}; // Maps a child SVG ID to its parent SVG ID
    const allElements = {}; // All nodes and clusters, for easy lookup

    // 1. Collect all nodes
    svgElement.querySelectorAll('g.node').forEach(nodeEl => {
    const svgId = nodeEl.id;
        if (!svgId) return;

        let textContent = "";
        const pElementForText = nodeEl.querySelector('.label foreignObject div > span > p, .label foreignObject div > p');
        if (pElementForText) {
            let rawParts = [];
            pElementForText.childNodes.forEach(child => {
                if (child.nodeType === Node.TEXT_NODE) rawParts.push(child.textContent);
                else if (child.nodeName.toUpperCase() === 'BR') rawParts.push('<br>');
                else if (child.nodeType === Node.ELEMENT_NODE) rawParts.push(child.textContent || '');
            });
            textContent = rawParts.join('').trim().replace(/"/g, '#quot;');
        }
        if (!textContent.trim()) {
            const nodeLabel = nodeEl.querySelector('.nodeLabel, .label, foreignObject span, foreignObject div, text');
            if (nodeLabel && nodeLabel.textContent) {
                textContent = nodeLabel.textContent.trim().replace(/"/g, '#quot;');
            }
        }
        
        let mermaidId = svgId.replace(/^flowchart-/, '').replace(/-\d+$/, '');

        const bbox = nodeEl.getBoundingClientRect();
        if (bbox.width > 0 || bbox.height > 0) {
    nodes[svgId] = { 
                type: 'node',
      mermaidId: mermaidId, 
      text: textContent, 
                svgId: svgId,
                bbox: bbox,
            };
            allElements[svgId] = nodes[svgId];
        }
    });

    // 2. Collect all clusters
    svgElement.querySelectorAll('g.cluster').forEach(clusterEl => {
        const svgId = clusterEl.id;
        if (!svgId) return;

    let title = "";
        const labelEl = clusterEl.querySelector('.cluster-label, .label');
        if (labelEl && labelEl.textContent) {
            title = labelEl.textContent.trim();
    }
    if (!title) {
          title = svgId;
        }

        const rect = clusterEl.querySelector('rect');
        const bbox = rect ? rect.getBoundingClientRect() : clusterEl.getBoundingClientRect();

        if (bbox.width > 0 || bbox.height > 0) {
            clusters[svgId] = {
                type: 'cluster',
                mermaidId: svgId, // Use stable SVG ID for mermaid ID
      title: title, 
                svgId: svgId,
                bbox: bbox,
            };
            allElements[svgId] = clusters[svgId];
        }
    });

    // 3. Build hierarchy (parentMap) by checking for geometric containment
    for (const childId in allElements) {
        const child = allElements[childId];
        let potentialParentId = null;
        let minArea = Infinity;

        for (const parentId in clusters) {
            if (childId === parentId) continue;
            const parent = clusters[parentId];

            if (child.bbox.left >= parent.bbox.left &&
                child.bbox.right <= parent.bbox.right &&
                child.bbox.top >= parent.bbox.top &&
                child.bbox.bottom <= parent.bbox.bottom) {

                const area = parent.bbox.width * parent.bbox.height;
                if (area < minArea) {
                    minArea = area;
                    potentialParentId = parentId;
                }
            }
        }
        if (potentialParentId) {
            parentMap[childId] = potentialParentId;
        }
    }

    // 4. Process edges and assign to their lowest common ancestor cluster
    const edges = [];
    const edgeLabels = {};
    svgElement.querySelectorAll('g.edgeLabel').forEach(labelEl => {
        const text = labelEl.textContent?.trim();
        const bbox = labelEl.getBoundingClientRect();
        if(text) {
             edgeLabels[labelEl.id] = {
                text,
                x: bbox.left + bbox.width / 2,
                y: bbox.top + bbox.height / 2
            };
        }
    });
  
  svgElement.querySelectorAll('path.flowchart-link').forEach(path => {
        const pathId = path.id;
    if (!pathId) return;
    
    let sourceNode = null;
    let targetNode = null;
        let idParts = pathId.replace(/^(L_|FL_)/, '').split('_');
        if(idParts.length > 1 && idParts[idParts.length-1].match(/^\d+$/)){
            idParts.pop();
        }
        idParts = idParts.join('_');

        for (let i = 1; i < idParts.length; i++) {
            const potentialSourceName = idParts.substring(0,i);
            const potentialTargetName = idParts.substring(i);
             const foundSourceNode = Object.values(nodes).find(n => n.mermaidId === potentialSourceName);
             const foundTargetNode = Object.values(nodes).find(n => n.mermaidId === potentialTargetName);
             if(foundSourceNode && foundTargetNode){
                 sourceNode = foundSourceNode;
                 targetNode = foundTargetNode;
                 break;
             }
        }
        
         if (!sourceNode || !targetNode) { // Fallback for complex names
            const pathIdParts = pathId.replace(/^(L_|FL_)/, '').split('_');
            if(pathIdParts.length > 2){
                 for (let i = 1; i < pathIdParts.length; i++) {
                    const sName = pathIdParts.slice(0, i).join('_');
                    const tName = pathIdParts.slice(i, pathIdParts.length -1).join('_');
                    const foundSourceNode = Object.values(nodes).find(n => n.mermaidId === sName);
                    const foundTargetNode = Object.values(nodes).find(n => n.mermaidId === tName);
                     if(foundSourceNode && foundTargetNode){
                         sourceNode = foundSourceNode;
                         targetNode = foundTargetNode;
          break;
                     }
                }
            }
        }

        if (!sourceNode || !targetNode) {
            console.warn("Could not determine source/target for edge:", pathId);
            return;
        }

        let label = "";
        try {
            const totalLength = path.getTotalLength();
            if (totalLength > 0) {
                const midPoint = path.getPointAtLength(totalLength / 2);
        let closestLabel = null;
        let closestDist = Infinity;
                for (const labelId in edgeLabels) {
                    const currentLabel = edgeLabels[labelId];
                    const dist = Math.sqrt(Math.pow(currentLabel.x - midPoint.x, 2) + Math.pow(currentLabel.y - midPoint.y, 2));
          if (dist < closestDist) {
            closestDist = dist;
                        closestLabel = currentLabel;
          }
        }
                if (closestLabel && closestDist < 75) {
          label = closestLabel.text;
        }
      }
        } catch (e) {
            console.error("Error matching label for edge " + pathId, e);
        }
        
        const labelPart = label ? `|"${label}"|` : "";
    const edgeText = `${sourceNode.mermaidId} -->${labelPart} ${targetNode.mermaidId}`;
    
        // Find Lowest Common Ancestor
        const sourceAncestors = [parentMap[sourceNode.svgId]];
        while (sourceAncestors[sourceAncestors.length - 1]) {
            sourceAncestors.push(parentMap[sourceAncestors[sourceAncestors.length - 1]]);
        }
        let lca = parentMap[targetNode.svgId];
        while (lca && !sourceAncestors.includes(lca)) {
            lca = parentMap[lca];
        }
        
        edges.push({ text: edgeText, parentId: lca || 'root' });
    });
    
    // 5. Generate Mermaid output
    const definedNodeMermaidIds = new Set();
  for (const svgId in nodes) {
    const node = nodes[svgId];
        if (!definedNodeMermaidIds.has(node.mermaidId)) {
      mermaidCode += `${node.mermaidId}["${node.text}"]\n`;
            definedNodeMermaidIds.add(node.mermaidId);
        }
    }
    mermaidCode += '\n';
    
    // Group children and edges by parent
    const childrenMap = {};
    const edgeMap = {};

    for (const childId in parentMap) {
        const parentId = parentMap[childId];
        if (!childrenMap[parentId]) childrenMap[parentId] = [];
        childrenMap[parentId].push(childId);
    }
    
    edges.forEach(edge => {
        const parentId = edge.parentId || 'root';
        if (!edgeMap[parentId]) edgeMap[parentId] = [];
        edgeMap[parentId].push(edge.text);
    });
    
    // Add top-level edges
    (edgeMap['root'] || []).forEach(edgeText => {
        mermaidCode += `${edgeText}\n`;
    });

    function buildSubgraphOutput(clusterId) {
        const cluster = clusters[clusterId];
        if (!cluster) return;

        mermaidCode += `\nsubgraph ${cluster.mermaidId} ["${cluster.title}"]\n`;
        
        const childItems = childrenMap[clusterId] || [];
        
        // Render nodes within this subgraph
        childItems.filter(id => nodes[id]).forEach(nodeId => {
            mermaidCode += `    ${nodes[nodeId].mermaidId}\n`;
        });
        
        // Render edges within this subgraph
        (edgeMap[clusterId] || []).forEach(edgeText => {
            mermaidCode += `    ${edgeText}\n`;
        });
        
        // Render nested subgraphs
        childItems.filter(id => clusters[id]).forEach(subClusterId => {
            buildSubgraphOutput(subClusterId);
        });
        
        mermaidCode += "end\n";
    }

    const topLevelClusters = Object.keys(clusters).filter(id => !parentMap[id]);
    topLevelClusters.forEach(buildSubgraphOutput);
  
  if (Object.keys(nodes).length === 0 && Object.keys(clusters).length === 0) return null;
  return '```mermaid\n' + mermaidCode.trim() + '\n```';
}

// Function for Class Diagram (ensure this exists from previous responses)
function convertClassDiagramSvgToMermaidText(svgElement) {
  if (!svgElement) return null;
  const mermaidLines = ['classDiagram'];
  const classData = {}; 

  // 1. Parse Classes and their geometric information
  svgElement.querySelectorAll('g.node.default[id^="classId-"]').forEach(node => {
    const classIdSvg = node.getAttribute('id'); 
    if (!classIdSvg) return;
    
    const classNameMatch = classIdSvg.match(/^classId-([^-]+(?:-[^-]+)*)-(\d+)$/);
    if (!classNameMatch) return;
    const className = classNameMatch[1];

    let cx = 0, cy = 0, halfWidth = 0, halfHeight = 0;
    const transform = node.getAttribute('transform');
    if (transform) {
      const match = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
      if (match) {
        cx = parseFloat(match[1]);
        cy = parseFloat(match[2]);
      }
    }
    const pathForBounds = node.querySelector('g.basic.label-container > path[d^="M-"]');
    if (pathForBounds) {
      const d = pathForBounds.getAttribute('d');
      const dMatch = d.match(/M-([0-9.]+)\s+-([0-9.]+)/); // Extracts W and H from M-W -H
      if (dMatch && dMatch.length >= 3) {
        halfWidth = parseFloat(dMatch[1]);
        halfHeight = parseFloat(dMatch[2]);
      }
    }

    if (!classData[className]) {
        classData[className] = { 
            stereotype: "", 
            members: [], 
            methods: [], 
            svgId: classIdSvg, 
            x: cx, 
            y: cy, 
            width: halfWidth * 2, 
            height: halfHeight * 2 
        };
    }
    const stereotypeElem = node.querySelector('g.annotation-group.text foreignObject span.nodeLabel p, g.annotation-group.text foreignObject div p');
    if (stereotypeElem && stereotypeElem.textContent.trim()) {
        classData[className].stereotype = stereotypeElem.textContent.trim();
    }
    node.querySelectorAll('g.members-group.text g.label foreignObject span.nodeLabel p, g.members-group.text g.label foreignObject div p').forEach(m => {
      const txt = m.textContent.trim();
      if (txt) classData[className].members.push(txt);
    });
    node.querySelectorAll('g.methods-group.text g.label foreignObject span.nodeLabel p, g.methods-group.text g.label foreignObject div p').forEach(m => {
      const txt = m.textContent.trim();
      if (txt) classData[className].methods.push(txt);
    });
  });

  // 2. Parse Notes
  const notes = [];
  
  // Method 1: Find traditional rect.note and text.noteText
  svgElement.querySelectorAll('g').forEach(g => {
    const noteRect = g.querySelector('rect.note');
    const noteText = g.querySelector('text.noteText');
    
    if (noteRect && noteText) {
      const text = noteText.textContent.trim();
      const x = parseFloat(noteRect.getAttribute('x'));
      const y = parseFloat(noteRect.getAttribute('y'));
      const width = parseFloat(noteRect.getAttribute('width'));
      const height = parseFloat(noteRect.getAttribute('height'));
      
      if (text && !isNaN(x) && !isNaN(y)) {
        notes.push({
          text: text,
          x: x,
          y: y,
          width: width || 0,
          height: height || 0,
          id: g.id || `note_${notes.length}`
        });
      }
    }
  });
  
  // Method 2: Find other note formats (like node undefined type)
  svgElement.querySelectorAll('g.node.undefined, g[id^="note"]').forEach(g => {
    // Check if it's a note (by background color, id or other features)
    const hasNoteBackground = g.querySelector('path[fill="#fff5ad"], path[style*="#fff5ad"], path[style*="fill:#fff5ad"]');
    const isNoteId = g.id && g.id.includes('note');
    
    if (hasNoteBackground || isNoteId) {
      // Try to get text from foreignObject
      let text = '';
      const foreignObject = g.querySelector('foreignObject');
      if (foreignObject) {
        const textEl = foreignObject.querySelector('p, span.nodeLabel, .nodeLabel');
        if (textEl) {
          text = textEl.textContent.trim();
        }
      }
      
      // If no text found, try other selectors
      if (!text) {
        const textEl = g.querySelector('text, .label text, tspan');
        if (textEl) {
          text = textEl.textContent.trim();
        }
      }
      
      if (text) {
        // Get position information
        const transform = g.getAttribute('transform');
        let x = 0, y = 0;
        if (transform) {
          const match = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
          if (match) {
            x = parseFloat(match[1]);
            y = parseFloat(match[2]);
          }
        }
        
        // Check if this note has already been added
        const existingNote = notes.find(n => n.text === text && Math.abs(n.x - x) < 10 && Math.abs(n.y - y) < 10);
        if (!existingNote) {
          notes.push({
            text: text,
            x: x,
            y: y,
            width: 0,
            height: 0,
            id: g.id || `note_${notes.length}`
          });
        }
      }
    }
  });

  // 3. Parse Note-to-Class Connections
  const noteTargets = {}; // Maps note.id to target className
  const connectionThreshold = 50; // Increase connection threshold

  // Find note connection paths, support multiple path types
  const noteConnections = [
    ...svgElement.querySelectorAll('path.relation.edge-pattern-dotted'),
    ...svgElement.querySelectorAll('path[id^="edgeNote"]'),
    ...svgElement.querySelectorAll('path.edge-thickness-normal.edge-pattern-dotted')
  ];
  
  noteConnections.forEach(pathEl => {
    const dAttr = pathEl.getAttribute('d');
    if (!dAttr) return;

    // Improved path parsing, support Bezier curves
    const pathPoints = [];
    
    // Parse various path commands
    const commands = dAttr.match(/[A-Za-z][^A-Za-z]*/g) || [];
    let currentX = 0, currentY = 0;
    
    commands.forEach(cmd => {
      const parts = cmd.match(/[A-Za-z]|[-+]?\d*\.?\d+/g) || [];
      const type = parts[0];
      const coords = parts.slice(1).map(Number);
      
      switch(type.toUpperCase()) {
        case 'M': // Move to
          if (coords.length >= 2) {
            currentX = coords[0];
            currentY = coords[1];
            pathPoints.push({x: currentX, y: currentY});
          }
          break;
        case 'L': // Line to
          for (let i = 0; i < coords.length; i += 2) {
            if (coords[i+1] !== undefined) {
              currentX = coords[i];
              currentY = coords[i+1];
              pathPoints.push({x: currentX, y: currentY});
            }
          }
          break;
        case 'C': // Cubic bezier
          for (let i = 0; i < coords.length; i += 6) {
            if (coords[i+5] !== undefined) {
              // Get end point coordinates
              currentX = coords[i+4];
              currentY = coords[i+5];
              pathPoints.push({x: currentX, y: currentY});
            }
          }
          break;
        case 'Q': // Quadratic bezier
          for (let i = 0; i < coords.length; i += 4) {
            if (coords[i+3] !== undefined) {
              currentX = coords[i+2];
              currentY = coords[i+3];
              pathPoints.push({x: currentX, y: currentY});
            }
          }
          break;
      }
    });

    if (pathPoints.length < 2) return;
    
    const pathStart = pathPoints[0];
    const pathEnd = pathPoints[pathPoints.length - 1];

    // Find the closest note to path start point
    let closestNote = null;
    let minDistToNote = Infinity;
    notes.forEach(note => {
      const dist = Math.sqrt(Math.pow(note.x - pathStart.x, 2) + Math.pow(note.y - pathStart.y, 2));
      if (dist < minDistToNote) {
        minDistToNote = dist;
        closestNote = note;
      }
    });

    // Find the closest class to path end point
    let targetClassName = null;
    let minDistToClass = Infinity;
    for (const currentClassName in classData) {
      const classInfo = classData[currentClassName];
      const classCenterX = classInfo.x;
      const classCenterY = classInfo.y;
      const classWidth = classInfo.width || 200; // Default width
      const classHeight = classInfo.height || 200; // Default height

      // Calculate distance from path end to class center
      const distToCenter = Math.sqrt(
        Math.pow(pathEnd.x - classCenterX, 2) + 
        Math.pow(pathEnd.y - classCenterY, 2)
      );

      // Also calculate distance to class boundary
      const classLeft = classCenterX - classWidth/2;
      const classRight = classCenterX + classWidth/2;
      const classTop = classCenterY - classHeight/2;
      const classBottom = classCenterY + classHeight/2;
      
      const dx = Math.max(classLeft - pathEnd.x, 0, pathEnd.x - classRight);
      const dy = Math.max(classTop - pathEnd.y, 0, pathEnd.y - classBottom);
      const distToEdge = Math.sqrt(dx*dx + dy*dy);

      // Use the smaller distance as the judgment criterion
      const finalDist = Math.min(distToCenter, distToEdge + classWidth/4);
      
      if (finalDist < minDistToClass) {
        minDistToClass = finalDist;
        targetClassName = currentClassName;
      }
    }
    
    // Relax connection conditions
    if (closestNote && targetClassName && 
        minDistToNote < connectionThreshold && 
        minDistToClass < connectionThreshold * 2) {
      
      const existing = noteTargets[closestNote.id];
      const currentScore = minDistToNote + minDistToClass;
      
      if (!existing || currentScore < existing.score) {
        noteTargets[closestNote.id] = { 
          name: targetClassName, 
          score: currentScore,
          noteDistance: minDistToNote,
          classDistance: minDistToClass
        };
      }
    }
  });

  // 4. Add Note Definitions to Mermaid output
  const noteMermaidLines = [];
  notes.forEach(note => {
    const targetInfo = noteTargets[note.id];
    if (targetInfo && targetInfo.name) {
      noteMermaidLines.push(`    note for ${targetInfo.name} "${note.text}"`);
    } else {
      noteMermaidLines.push(`    note "${note.text}"`);
    }
  });
  // Insert notes after 'classDiagram' line
  if (noteMermaidLines.length > 0) {
    mermaidLines.splice(1, 0, ...noteMermaidLines);
  }
  
  // 5. Add Class Definitions
  for (const className in classData) {
    const data = classData[className];
    if (data.stereotype) {
        mermaidLines.push(`    class ${className} {`);
        mermaidLines.push(`        ${data.stereotype}`);
    } else {
        mermaidLines.push(`    class ${className} {`);
    }
    data.members.forEach(member => { mermaidLines.push(`        ${member}`); });
    data.methods.forEach(method => { mermaidLines.push(`        ${method}`); });
    mermaidLines.push('    }');
  }

  const pathElements = Array.from(svgElement.querySelectorAll('path.relation[id^="id_"]'));
  const labelElements = Array.from(svgElement.querySelectorAll('g.edgeLabels .edgeLabel foreignObject p'));

  pathElements.forEach((path, index) => {
    const id = path.getAttribute('id'); 
    if (!id || !id.startsWith('id_')) return;

    // Remove 'id_' prefix and trailing number (e.g., '_1')
    let namePart = id.substring(3).replace(/_\d+$/, '');

    const idParts = namePart.split('_');
    let fromClass = null;
    let toClass = null;

    // Iterate through possible split points to find valid class names
    for (let i = 1; i < idParts.length; i++) {
        const potentialFrom = idParts.slice(0, i).join('_');
        const potentialTo = idParts.slice(i).join('_');
        
        if (classData[potentialFrom] && classData[potentialTo]) {
            fromClass = potentialFrom;
            toClass = potentialTo;
            break; // Found a valid pair
        }
    }

    if (!fromClass || !toClass) {
        console.error("Could not parse class relation from ID:", id);
        return; // Skip if we couldn't parse
    }
    
    // Get key attributes
    const markerEndAttr = path.getAttribute('marker-end') || "";
    const markerStartAttr = path.getAttribute('marker-start') || "";
    const pathClass = path.getAttribute('class') || "";
    
    // Determine line style: solid or dashed
    const isDashed = path.classList.contains('dashed-line') || 
                     path.classList.contains('dotted-line') || 
                     pathClass.includes('dashed') || 
                     pathClass.includes('dotted');
    const lineStyle = isDashed ? ".." : "--";
    
    let relationshipType = "";
    
    // Inheritance relation: <|-- or --|> (corrected inheritance relationship judgment)
    if (markerStartAttr.includes('extensionStart')) { 
        // marker-start has extension, arrow at start point, means: toClass inherits fromClass
        if (isDashed) {
            // Dashed inheritance (implementation relationship): fromClass <|.. toClass
            relationshipType = `${fromClass} <|.. ${toClass}`;
        } else {
            // Solid inheritance: fromClass <|-- toClass
        relationshipType = `${fromClass} <|${lineStyle} ${toClass}`;
    } 
    } 
    else if (markerEndAttr.includes('extensionEnd')) { 
        // marker-end has extension, arrow at end point, means: fromClass inherits toClass
        if (isDashed) {
            // Dashed inheritance (implementation relationship): toClass <|.. fromClass
            relationshipType = `${toClass} <|.. ${fromClass}`;
        } else {
            // Solid inheritance: toClass <|-- fromClass
            relationshipType = `${toClass} <|${lineStyle} ${fromClass}`;
        }
    }
    // Implementation relation: ..|> (corrected implementation relationship judgment)
    else if (markerStartAttr.includes('lollipopStart') || markerStartAttr.includes('implementStart')) {
        relationshipType = `${toClass} ..|> ${fromClass}`;
    }
    else if (markerEndAttr.includes('implementEnd') || markerEndAttr.includes('lollipopEnd') || 
             (markerEndAttr.includes('interfaceEnd') && isDashed)) {
        relationshipType = `${fromClass} ..|> ${toClass}`;
    }
    // Composition relation: *-- (corrected composition relationship judgment)
    else if (markerStartAttr.includes('compositionStart')) {
        // marker-start has composition, diamond at start point, means: fromClass *-- toClass
        relationshipType = `${fromClass} *${lineStyle} ${toClass}`;
    }
    else if (markerEndAttr.includes('compositionEnd') || 
             markerEndAttr.includes('diamondEnd') && markerEndAttr.includes('filled')) { 
        relationshipType = `${toClass} *${lineStyle} ${fromClass}`;
    } 
    // Aggregation relation: o-- (corrected aggregation relationship judgment)
    else if (markerStartAttr.includes('aggregationStart')) {
        // marker-start has aggregation, empty diamond at start point, means: toClass --o fromClass
        relationshipType = `${toClass} ${lineStyle}o ${fromClass}`;
    }
    else if (markerEndAttr.includes('aggregationEnd') || 
             markerEndAttr.includes('diamondEnd') && !markerEndAttr.includes('filled')) { 
        relationshipType = `${fromClass} o${lineStyle} ${toClass}`;
    } 
    // Dependency relation: ..> or --> (corrected dependency relationship judgment)
    else if (markerStartAttr.includes('dependencyStart')) {
        if (isDashed) {
        relationshipType = `${toClass} <.. ${fromClass}`;
        } else {
            relationshipType = `${toClass} <-- ${fromClass}`;
    }
    }
    else if (markerEndAttr.includes('dependencyEnd')) { 
        if (isDashed) {
        relationshipType = `${fromClass} ..> ${toClass}`;
        } else {
            relationshipType = `${fromClass} --> ${toClass}`;
    }
    }
    // Association relation: --> (corrected association relationship judgment)
    else if (markerStartAttr.includes('arrowStart') || markerStartAttr.includes('openStart')) {
        relationshipType = `${toClass} <${lineStyle} ${fromClass}`;
    }
    else if (markerEndAttr.includes('arrowEnd') || markerEndAttr.includes('openEnd')) { 
        relationshipType = `${fromClass} ${lineStyle}> ${toClass}`;
    }
    // Arrowless solid line link: --
    else if (lineStyle === "--" && !markerEndAttr.includes('End') && !markerStartAttr.includes('Start')) { 
        relationshipType = `${fromClass} -- ${toClass}`;
    }
    // Arrowless dashed line link: ..
    else if (lineStyle === ".." && !markerEndAttr.includes('End') && !markerStartAttr.includes('Start')) {
        relationshipType = `${fromClass} .. ${toClass}`;
    }
    // Default relation
    else {
        relationshipType = `${fromClass} ${lineStyle} ${toClass}`;
    }
    
    // Get relationship label text
    const labelText = (labelElements[index] && labelElements[index].textContent) ? 
                       labelElements[index].textContent.trim() : "";
    
    if (relationshipType) {
        mermaidLines.push(`    ${relationshipType}${labelText ? ' : ' + labelText : ''}`);
    }
  });

  if (mermaidLines.length <= 1 && Object.keys(classData).length === 0 && notes.length === 0) return null;
  return '```mermaid\n' + mermaidLines.join('\n') + '\n```';
}

/**
 * Helper: Convert SVG Sequence Diagram to Mermaid code
 * @param {SVGElement} svgElement - The SVG DOM element for the sequence diagram
 * @returns {string|null}
 */
function convertSequenceDiagramSvgToMermaidText(svgElement) {
    if (!svgElement) return null;

    // 1. Parse participants 
    const participants = [];
    console.log("Looking for sequence participants..."); // DEBUG
    
    // Find all participant text elements
    svgElement.querySelectorAll('text.actor-box').forEach((textEl) => {
        const name = textEl.textContent.trim().replace(/^"|"$/g, ''); // Remove quotes
        const x = parseFloat(textEl.getAttribute('x'));
        console.log("Found participant:", name, "at x:", x); // DEBUG
        if (name && !isNaN(x)) {
            participants.push({ name, x });
        }
    });
    
    console.log("Total participants found:", participants.length); // DEBUG
    participants.sort((a, b) => a.x - b.x);
    
    // Remove duplicate participants
    const uniqueParticipants = [];
    const seenNames = new Set();
    participants.forEach(p => {
        if (!seenNames.has(p.name)) {
            uniqueParticipants.push(p);
            seenNames.add(p.name);
        }
    });

    // 2. Parse Notes
    const notes = [];
    svgElement.querySelectorAll('g').forEach(g => {
        const noteRect = g.querySelector('rect.note');
        const noteText = g.querySelector('text.noteText');
        
        if (noteRect && noteText) {
            const text = noteText.textContent.trim();
            const x = parseFloat(noteRect.getAttribute('x'));
            const width = parseFloat(noteRect.getAttribute('width'));
            const leftX = x;
            const rightX = x + width;
            
            // Find all participants within note coverage range
            const coveredParticipants = [];
            uniqueParticipants.forEach(p => {
                // Check if participant is within note's horizontal range
                if (p.x >= leftX && p.x <= rightX) {
                    coveredParticipants.push(p);
                }
            });
            
            // Sort by x coordinate
            coveredParticipants.sort((a, b) => a.x - b.x);
            
            if (coveredParticipants.length > 0) {
                let noteTarget;
                if (coveredParticipants.length === 1) {
                    // Single participant
                    noteTarget = coveredParticipants[0].name;
                } else {
                    // Multiple participants, use first and last
                    const firstParticipant = coveredParticipants[0].name;
                    const lastParticipant = coveredParticipants[coveredParticipants.length - 1].name;
                    noteTarget = `${firstParticipant},${lastParticipant}`;
                }
                
                notes.push({
                    text: text,
                    target: noteTarget,
                    y: parseFloat(noteRect.getAttribute('y'))
                });
            }
        }
    });
    
    // 3. Parse message lines and message text
    const messages = [];
    
    // Collect all message texts
    const messageTexts = [];
    svgElement.querySelectorAll('text.messageText').forEach(textEl => {
        const text = textEl.textContent.trim();
        const y = parseFloat(textEl.getAttribute('y'));
        const x = parseFloat(textEl.getAttribute('x'));
        if (text && !isNaN(y)) {
            messageTexts.push({ text, y, x });
        }
    });
    messageTexts.sort((a, b) => a.y - b.y);
    console.log("Found message texts:", messageTexts.length); // DEBUG
    
    // Collect all message lines
    const messageLines = [];
    svgElement.querySelectorAll('line.messageLine0, line.messageLine1').forEach(lineEl => {
        const x1 = parseFloat(lineEl.getAttribute('x1'));
        const y1 = parseFloat(lineEl.getAttribute('y1'));
        const x2 = parseFloat(lineEl.getAttribute('x2'));
        const y2 = parseFloat(lineEl.getAttribute('y2'));
        const isDashed = lineEl.classList.contains('messageLine1');
        
        if (!isNaN(x1) && !isNaN(y1) && !isNaN(x2) && !isNaN(y2)) {
            messageLines.push({ x1, y1, x2, y2, isDashed });
        }
    });
    
    // Collect all curved message paths (self messages)
    svgElement.querySelectorAll('path.messageLine0, path.messageLine1').forEach(pathEl => {
        const d = pathEl.getAttribute('d');
        const isDashed = pathEl.classList.contains('messageLine1');
        
        if (d) {
            // Parse path, check if it's a self message
            const moveMatch = d.match(/M\s*([^,\s]+)[,\s]+([^,\s]+)/);
            const endMatch = d.match(/([^,\s]+)[,\s]+([^,\s]+)$/);
            
            if (moveMatch && endMatch) {
                const x1 = parseFloat(moveMatch[1]);
                const y1 = parseFloat(moveMatch[2]);
                const x2 = parseFloat(endMatch[1]);
                const y2 = parseFloat(endMatch[2]);
                
                // Check if it's a self message (start and end x coordinates are close)
                if (Math.abs(x1 - x2) < 20) { // Allow some margin of error
                    messageLines.push({ 
                        x1, y1, x2, y2, isDashed, 
                        isSelfMessage: true 
                    });
                }
            }
        }
    });
    
    messageLines.sort((a, b) => a.y1 - b.y1);
    console.log("Found message lines:", messageLines.length); // DEBUG
    
    // 4. Match message lines and message text
    for (let i = 0; i < Math.min(messageLines.length, messageTexts.length); i++) {
        const line = messageLines[i];
        const messageText = messageTexts[i];
        
        let fromParticipant = null;
        let toParticipant = null;
        
        if (line.isSelfMessage) {
            // Self message - find participant closest to x1
            let minDist = Infinity;
            for (const p of uniqueParticipants) {
                const dist = Math.abs(p.x - line.x1);
                if (dist < minDist) {
                    minDist = dist;
                    fromParticipant = toParticipant = p.name;
                }
            }
        } else {
            // Find sender and receiver based on x coordinates
            let minDist1 = Infinity;
            for (const p of uniqueParticipants) {
                const dist = Math.abs(p.x - line.x1);
                if (dist < minDist1) {
                    minDist1 = dist;
                    fromParticipant = p.name;
                }
            }
            
            let minDist2 = Infinity;
            for (const p of uniqueParticipants) {
                const dist = Math.abs(p.x - line.x2);
                if (dist < minDist2) {
                    minDist2 = dist;
                    toParticipant = p.name;
                }
            }
        }
        
        if (fromParticipant && toParticipant) {
            // Determine arrow type
            let arrow;
            if (line.isDashed) {
                arrow = '-->>'; // Dashed arrow
            } else {
                arrow = '->>'; // Solid arrow
            }
            
            messages.push({
                from: fromParticipant,
                to: toParticipant,
                text: messageText.text,
                arrow: arrow,
                y: line.y1,
                isSelfMessage: line.isSelfMessage || false
            });
            
            console.log(`Message ${i + 1}: ${fromParticipant} ${arrow} ${toParticipant}: ${messageText.text}`); // DEBUG
        }
    }

    // 5. Parse loop areas
    const loops = [];
    const loopLines = svgElement.querySelectorAll('line.loopLine');
    if (loopLines.length >= 4) {
        const xs = Array.from(loopLines).map(line => [
            parseFloat(line.getAttribute('x1')),
            parseFloat(line.getAttribute('x2'))
        ]).flat();
        const ys = Array.from(loopLines).map(line => [
            parseFloat(line.getAttribute('y1')),
            parseFloat(line.getAttribute('y2'))
        ]).flat();
        
        const xMin = Math.min(...xs);
        const xMax = Math.max(...xs);
        const yMin = Math.min(...ys);
        const yMax = Math.max(...ys);
        
        let loopText = '';
        const loopTextEl = svgElement.querySelector('.loopText');
        if (loopTextEl) {
            loopText = loopTextEl.textContent.trim();
        }
        
        loops.push({ xMin, xMax, yMin, yMax, text: loopText });
        console.log("Found loop:", loopText, "from y", yMin, "to", yMax); // DEBUG
    }

    // 6. Generate Mermaid code
    let mermaidOutput = "sequenceDiagram\n";
    
    // Add participants
    uniqueParticipants.forEach(p => {
        mermaidOutput += `  participant ${p.name}\n`;
    });
    mermaidOutput += "\n";

    // Sort all events by y coordinate (messages, notes, loops)
    const events = [];
    
    messages.forEach(msg => {
        events.push({ type: 'message', y: msg.y, data: msg });
    });
    
    notes.forEach(note => {
        events.push({ type: 'note', y: note.y, data: note });
    });
    
    loops.forEach(loop => {
        events.push({ type: 'loop_start', y: loop.yMin - 1, data: loop });
        events.push({ type: 'loop_end', y: loop.yMax + 1, data: loop });
    });
    
    events.sort((a, b) => a.y - b.y);
    
    // Generate events
    let loopStack = [];
    events.forEach(event => {
        if (event.type === 'loop_start') {
            const text = event.data.text ? ` ${event.data.text}` : '';
            mermaidOutput += `  loop${text}\n`;
            loopStack.push(event.data);
        } else if (event.type === 'loop_end') {
            if (loopStack.length > 0) {
                mermaidOutput += `  end\n`;
                loopStack.pop();
            }
        } else if (event.type === 'note') {
            const indent = loopStack.length > 0 ? '  ' : '';
            mermaidOutput += `${indent}  note over ${event.data.target}: ${event.data.text}\n`;
        } else if (event.type === 'message') {
            const indent = loopStack.length > 0 ? '  ' : '';
            const msg = event.data;
            mermaidOutput += `${indent}  ${msg.from}${msg.arrow}${msg.to}: ${msg.text}\n`;
        }
    });
    
    // Close remaining loops
    while (loopStack.length > 0) {
        mermaidOutput += `  end\n`;
        loopStack.pop();
    }

    if (uniqueParticipants.length === 0 && messages.length === 0) return null;
    console.log("Sequence diagram conversion completed. Participants:", uniqueParticipants.length, "Messages:", messages.length, "Notes:", notes.length); // DEBUG
    console.log("Generated sequence mermaid code:", mermaidOutput.substring(0, 200) + "..."); // DEBUG
    return '```mermaid\n' + mermaidOutput.trim() + '\n```';
}

/**
 * Helper: Convert SVG State Diagram to Mermaid code
 * @param {SVGElement} svgElement - The SVG DOM element for the state diagram
 * @returns {string|null}
 */
function convertStateDiagramSvgToMermaidText(svgElement) {
    if (!svgElement) return null;

    console.log("Converting state diagram...");
    
    const nodes = [];

    // 1. Parse all states
    svgElement.querySelectorAll('g.node.statediagram-state').forEach(stateEl => {
        const stateName = stateEl.querySelector('foreignObject .nodeLabel p, foreignObject .nodeLabel span')?.textContent.trim();
        if (!stateName) return;

        const transform = stateEl.getAttribute('transform');
        const rect = stateEl.querySelector('rect.basic.label-container');
        if (!transform || !rect) return;

        const transformMatch = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
        if (!transformMatch) return;

        const tx = parseFloat(transformMatch[1]);
        const ty = parseFloat(transformMatch[2]);
        const rx = parseFloat(rect.getAttribute('x'));
        const ry = parseFloat(rect.getAttribute('y'));
        const width = parseFloat(rect.getAttribute('width'));
        const height = parseFloat(rect.getAttribute('height'));

        nodes.push({
            name: stateName,
            x1: tx + rx,
            y1: ty + ry,
            x2: tx + rx + width,
            y2: ty + ry + height
        });
        console.log(`Found State: ${stateName}`, nodes[nodes.length-1]);
    });

    // 2. Find start state
    const startStateEl = svgElement.querySelector('g.node.default circle.state-start');
    if (startStateEl) {
        const startGroup = startStateEl.closest('g.node');
        const transform = startGroup.getAttribute('transform');
        const transformMatch = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
        const r = parseFloat(startStateEl.getAttribute('r'));
        if (transformMatch && r) {
            const tx = parseFloat(transformMatch[1]);
            const ty = parseFloat(transformMatch[2]);
            nodes.push({
                name: '[*]',
                x1: tx - r,
                y1: ty - r,
                x2: tx + r,
                y2: ty + r,
                isSpecial: true
            });
            console.log("Found Start State", nodes[nodes.length-1]);
        }
    }

    // 3. Find end state
    svgElement.querySelectorAll('g.node.default').forEach(endGroup => {
        if (endGroup.querySelectorAll('path').length >= 2) {
             const transform = endGroup.getAttribute('transform');
             if(transform) {
                const transformMatch = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
                if (transformMatch) {
                    const tx = parseFloat(transformMatch[1]);
                    const ty = parseFloat(transformMatch[2]);
                    const r = 7; // Mermaid end circle radius is 7
                    nodes.push({
                        name: '[*]',
                        x1: tx - r,
                        y1: ty - r,
                        x2: tx + r,
                        y2: ty + r,
                        isSpecial: true
                    });
                    console.log("Found End State", nodes[nodes.length-1]);
                }
            }
        }
    });

    // 4. Get all labels
    const labels = [];
    svgElement.querySelectorAll('g.edgeLabel').forEach(labelEl => {
        const text = labelEl.querySelector('foreignObject .edgeLabel p, foreignObject .edgeLabel span')?.textContent.trim().replace(/^"|"$/g, '');
        const transform = labelEl.getAttribute('transform');
        if (text && transform) {
            const match = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
            if (match) {
                labels.push({
                    text: text,
                    x: parseFloat(match[1]),
                    y: parseFloat(match[2])
                });
            }
        }
    });

    function getDistanceToBox(px, py, box) {
        const dx = Math.max(box.x1 - px, 0, px - box.x2);
        const dy = Math.max(box.y1 - py, 0, py - box.y2);
        return Math.sqrt(dx * dx + dy * dy);
    }

    function getDistance(x1, y1, x2, y2) {
        return Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2));
    }

    const transitions = [];

    // 5. Process paths
    svgElement.querySelectorAll('path.transition').forEach(pathEl => {
        const dAttr = pathEl.getAttribute('d');
        if (!dAttr) return;

        const startMatch = dAttr.match(/M\s*([^,\s]+)[,\s]+([^,\s]+)/);
        // More robustly find the last coordinate pair in the d string
        const pathSegments = dAttr.split(/[A-Za-z]/);
        const lastSegment = pathSegments[pathSegments.length-1].trim();
        const endCoords = lastSegment.split(/[\s,]+/).map(parseFloat);

        if (!startMatch || endCoords.length < 2) return;

        const startX = parseFloat(startMatch[1]);
        const startY = parseFloat(startMatch[2]);
        const endX = endCoords[endCoords.length - 2];
        const endY = endCoords[endCoords.length - 1];

        let sourceNode = null, targetNode = null;
        let minSourceDist = Infinity, minTargetDist = Infinity;

        nodes.forEach(node => {
            const distToStart = getDistanceToBox(startX, startY, node);
            if (distToStart < minSourceDist) {
                minSourceDist = distToStart;
                sourceNode = node;
            }
            const distToEnd = getDistanceToBox(endX, endY, node);
            if (distToEnd < minTargetDist) {
                minTargetDist = distToEnd;
                targetNode = node;
            }
        });

        let transitionLabel = '';
        if (sourceNode && targetNode && (minSourceDist < 5) && (minTargetDist < 5)) {
            // Find label
            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            let closestLabel = null;
            let minLabelDist = Infinity;

            labels.forEach(label => {
                const dist = getDistance(midX, midY, label.x, label.y);
                if (dist < minLabelDist) {
                    minLabelDist = dist;
                    closestLabel = label;
                }
            });

            if (closestLabel && minLabelDist < 150) { // Arbitrary threshold, seems to work
                transitionLabel = closestLabel.text;
            }
            
            if(sourceNode === targetNode) return; // Ignore self-loops for now
            
            const newTransition = {
                from: sourceNode.name,
                to: targetNode.name,
                label: transitionLabel
            };
            
            // Avoid adding duplicates
            if (!transitions.some(t => t.from === newTransition.from && t.to === newTransition.to && t.label === newTransition.label)) {
                 transitions.push(newTransition);
            }
        }
    });

    // 6. Generate Mermaid code
    let mermaidCode = "stateDiagram-v2\n";
    transitions.forEach(t => {
        let line = `    ${t.from} --> ${t.to}`;
        if (t.label) {
            line += ` : "${t.label}"`;
        }
        mermaidCode += line + '\n';
    });

    if (transitions.length === 0) return null;

    console.log("State diagram conversion completed. Transitions:", transitions.length);
    console.log("Generated state diagram mermaid code:", mermaidCode);
    
    return '```mermaid\n' + mermaidCode.trim() + '\n```';
}