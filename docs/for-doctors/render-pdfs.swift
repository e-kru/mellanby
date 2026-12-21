import Foundation
import CoreGraphics
import CoreText

struct Block: Decodable { let kind: String; let text: String; let cells: [String]? }
struct Document: Decodable { let name: String; let a6: Bool; let blocks: [Block] }
func c(_ v: CGFloat) -> CGColor { CGColor(gray: v, alpha: 1) }
func font(_ name: String, _ size: CGFloat) -> CTFont { CTFontCreateWithName(name as CFString, size, nil) }

enum RenderError: Error { case geometry(String) }
struct Drawer {
    let cg: CGContext
    let width: CGFloat, height: CGFloat, margin: CGFloat
    var y: CGFloat = 0
    var available: CGFloat { width-2*margin }
    func attributed(_ text: String, _ name: String, _ size: CGFloat, _ color: CGColor) -> NSAttributedString {
        NSAttributedString(string:text,attributes:[
            NSAttributedString.Key(rawValue:kCTFontAttributeName as String):font(name,size),
            NSAttributedString.Key(rawValue:kCTForegroundColorAttributeName as String):color
        ])
    }
    func measured(_ text: String, _ name: String, _ size: CGFloat, _ w: CGFloat) -> CGFloat {
        let attr=attributed(text,name,size,c(0.13))
        let fs=CTFramesetterCreateWithAttributedString(attr)
        return ceil(CTFramesetterSuggestFrameSizeWithConstraints(fs, CFRange(), nil, CGSize(width:w,height:10000), nil).height)+2
    }
    func draw(_ text: String,_ name: String,_ size: CGFloat,_ x: CGFloat,_ top: CGFloat,_ w: CGFloat,_ h: CGFloat,_ color: CGColor = c(0.13)) {
        let attr=attributed(text,name,size,color)
        let fs=CTFramesetterCreateWithAttributedString(attr)
        let path=CGPath(rect:CGRect(x:x,y:height-top-h,width:w,height:h),transform:nil)
        let frame=CTFramesetterCreateFrame(fs,CFRange(),path,nil)
        cg.textMatrix = .identity
        CTFrameDraw(frame,cg)
    }
    func line(_ x1: CGFloat,_ y1: CGFloat,_ x2: CGFloat,_ y2: CGFloat,_ gray:CGFloat=0.65,_ thick:CGFloat=0.6) {
        cg.setStrokeColor(c(gray)); cg.setLineWidth(thick); cg.move(to:CGPoint(x:x1,y:height-y1)); cg.addLine(to:CGPoint(x:x2,y:height-y2)); cg.strokePath()
    }
    mutating func add(_ text: String,_ name:String,_ size:CGFloat,_ after:CGFloat,_ color:CGColor=c(0.13),indent:CGFloat=0) {
        if text.isEmpty {return}
        let h=measured(text,name,size,available-indent)
        draw(text,name,size,margin+indent,y,available-indent,h,color); y += h+after
    }
    mutating func row(_ parts:[String], _ tableWidth:[CGFloat], _ header:Bool, _ small:CGFloat, _ paper:Bool) {
        let widths = tableWidth.map{$0*available}
        let name=header ? "HelveticaNeue-Bold" : "HelveticaNeue"
        let heights=zip(parts,widths).map{measured($0.0,name,small,$0.1-9)}
        let h=max(paper ? 29 : 26,(heights.max() ?? 0)+10)
        var x=margin
        if header {cg.setFillColor(c(0.94)); cg.fill(CGRect(x:x,y:height-y-h,width:available,height:h))}
        for (i,p) in parts.enumerated() {
            if i>=widths.count {break}
            draw(p,name,small,x+4,y+5,widths[i]-9,h-7)
            line(x,y,x,y+h)
            x += widths[i]
        }
        line(margin,y,margin+available,y)
        line(margin+available,y,margin+available,y+h)
        line(margin,y+h,margin+available,y+h)
        y += h
    }
}
let input=URL(fileURLWithPath:CommandLine.arguments[1]), target=URL(fileURLWithPath:CommandLine.arguments[2])
let docs=try JSONDecoder().decode([Document].self,from:Data(contentsOf:input))
for doc in docs {
    let size = doc.a6 ? CGSize(width:297.64,height:419.53) : CGSize(width:595.28,height:841.89)
    var box=CGRect(origin:.zero,size:size)
    let out=target.appendingPathComponent(doc.name+".pdf")
    guard let cg=CGContext(out as CFURL, mediaBox: &box, nil) else {throw RenderError.geometry(doc.name)}
    cg.beginPDFPage(nil); cg.setFillColor(c(1)); cg.fill(box)
    var d=Drawer(cg:cg,width:size.width,height:size.height,margin:doc.a6 ? 28 : 43)
    let f: CGFloat = doc.a6 ? 10.3 : 12.1
    d.y=d.margin
    d.add("mellanby","HelveticaNeue-Bold",doc.a6 ? 22 : 29,3)
    let tag = doc.name=="praxis-info" ? "PRAXISINFORMATION · ENTWURF" : doc.name=="patienten-info" ? "PATIENTENINFORMATION · ENTWURF" : doc.name=="infokarte" ? "INFORMATIONSKARTE · ENTWURF" : doc.name=="papierprotokoll" ? "PAPIERPROTOKOLL" : "BEISPIEL · SYNTHETISCHE DATEN"
    d.add(tag,"HelveticaNeue-Medium",doc.a6 ? 8.3 : 9.2,9,c(0.3)); d.line(d.margin,d.y,d.width-d.margin,d.y,0.2,1.1); d.y += 14
    var tableRows=0
    var tableWidths:[CGFloat]=[]
    for block in doc.blocks {
        switch block.kind {
        case "h1":
            d.add(block.text,"Georgia",doc.a6 ? 24 : doc.name=="beispielbericht" ? 29 : 34,12)
        case "h2":
            d.y += doc.a6 ? 3 : 5
            d.add(block.text,"HelveticaNeue-Bold",doc.a6 ? 12 : 16,4)
        case "li":
            d.add("• "+block.text,"HelveticaNeue",f,4,indent:8)
        case "p":
            var text=block.text
            if doc.name=="papierprotokoll" && text=="Zeitraum:" {text="Zeitraum: ________________________________"}
            d.add(text,"HelveticaNeue",f,7)
        case "tableRow":
            let cells=block.cells ?? []
            if tableRows == 0 {
                tableWidths = cells.count==7 ? [0.15,0.12,0.13,0.16,0.16,0.11,0.17] : cells.count==2 ? [0.43,0.57] : [0.33,0.34,0.33]
                d.y += 4
            }
            d.row(cells,tableWidths,tableRows==0,doc.name=="papierprotokoll" ? 10 : 9.7,doc.name=="papierprotokoll"); tableRows += 1
        case "tableEnd":
            d.y += 9; tableRows=0
        case "figcaption":
            // The self-contained HTML includes a visualized series. The fallback PDF
            // deliberately presents every measurement in its original tabular form.
            if doc.name=="beispielbericht" { d.add("Einzelmessungen im vollständigen Tabellenprotokoll; keine Interpretation.","HelveticaNeue",10,5,c(0.3)) }
        case "footer":
            d.y += 6; d.line(d.margin,d.y,d.width-d.margin,d.y); d.y += 7
            d.add(block.text,"HelveticaNeue",doc.a6 ? 8.6 : 9.3,1,c(0.28))
        default: break
        }
    }
    guard d.y < size.height-d.margin/2 else {throw RenderError.geometry("\(doc.name) overflows at \(d.y)/\(size.height)")}
    cg.endPDFPage(); cg.closePDF()
    print("\(doc.name).pdf \(Int(size.width))×\(Int(size.height)) pt, bottom \(Int(d.y))")
}
