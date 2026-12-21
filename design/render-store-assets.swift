import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

// Raster versions of design/assets/app-icon.svg; the square backgrounds
// intentionally leave corner masking to the Android launcher / Google Play.
let yellow = CGColor(red: 245/255, green: 231/255, blue: 168/255, alpha: 1)
let blue = CGColor(red: 64/255, green: 89/255, blue: 173/255, alpha: 1)
func p(_ x: CGFloat,_ y: CGFloat) -> CGPoint { CGPoint(x:x,y:y) }
func mark(_ ctx: CGContext, center: CGPoint, scale: CGFloat) {
    ctx.saveGState(); ctx.translateBy(x:center.x,y:center.y); ctx.scaleBy(x:scale,y:-scale); ctx.translateBy(x:-64,y:-64)
    let path=CGMutablePath(); path.move(to:p(22,84)); path.addLine(to:p(22,52));
    path.addCurve(to:p(64,51),control1:p(22,30),control2:p(57,22));
    path.addCurve(to:p(106,52),control1:p(71,22),control2:p(106,30));
    path.addLine(to:p(106,84)); path.addLine(to:p(90,84)); path.addLine(to:p(90,56));
    path.addCurve(to:p(71,56),control1:p(90,43),control2:p(71,43));
    path.addLine(to:p(71,84)); path.addLine(to:p(57,84)); path.addLine(to:p(57,56));
    path.addCurve(to:p(38,56),control1:p(57,43),control2:p(38,43));
    path.addLine(to:p(38,84)); path.closeSubpath();
    ctx.setFillColor(blue); ctx.addPath(path); ctx.fillPath(); ctx.fillEllipse(in:CGRect(x:59,y:22,width:10,height:10)); ctx.restoreGState()
}
func label(_ ctx: CGContext, _ value: String, _ size: CGFloat, _ font: String, _ at: CGPoint) {
    let attrs:[NSAttributedString.Key:Any] = [.init(kCTFontAttributeName as String):CTFontCreateWithName(font as CFString,size,nil), .init(kCTForegroundColorAttributeName as String):blue]
    let line=CTLineCreateWithAttributedString(NSAttributedString(string:value,attributes:attrs)); ctx.textPosition=at; CTLineDraw(line,ctx)
}
func png(_ file:String,_ w:Int,_ h:Int,alpha:Bool=false,_ drawing:(CGContext)->Void) {
    let bitmap=alpha ? CGImageAlphaInfo.premultipliedLast.rawValue : CGImageAlphaInfo.noneSkipLast.rawValue
    guard let ctx=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:0,space:CGColorSpace(name:CGColorSpace.sRGB)!,bitmapInfo:bitmap) else {fatalError("Context")}
    drawing(ctx); let url=URL(fileURLWithPath:file); guard let img=ctx.makeImage(),let dest=CGImageDestinationCreateWithURL(url as CFURL,UTType.png.identifier as CFString,1,nil) else {fatalError("Export")}
    CGImageDestinationAddImage(dest,img,nil); precondition(CGImageDestinationFinalize(dest))
}
for (file,size) in [("apps/mobile/assets/icon.png",1024),("design/store/play-icon.png",512)] {
    let n=CGFloat(size); png(file,size,size){ctx in ctx.setFillColor(yellow);ctx.fill(CGRect(x:0,y:0,width:n,height:n));mark(ctx,center:p(n/2,n/2),scale:n/128)}
}
png("apps/mobile/assets/adaptive-foreground.png",1024,1024,alpha:true){ctx in mark(ctx,center:p(512,512),scale:6)}
png("design/store/play-feature.png",1024,500){ctx in
    ctx.setFillColor(yellow);ctx.fill(CGRect(x:0,y:0,width:1024,height:500));mark(ctx,center:p(236,245),scale:2.55)
    label(ctx,"mellanby",77,"HelveticaNeue-Bold",p(405,270));label(ctx,"Dein Gesundheitstagebuch",30,"HelveticaNeue-Medium",p(410,219))
}
